import json
import re
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from database import (
    leads_col, lead_icp_analysis_col, lead_news_insights_col,
    lead_social_profiles_col, emails_col, lead_activities_col, prompts_col,
)
from scrapers.stub import enrich_lead
from services.lead_composer import (
    compose_lead_by_id, parse_icp_text, parse_news_text,
    social_profile_from_enrichment,
)
from services.openai_service import stream_openai_gen
from utils import to_oid

router = APIRouter()


FALLBACK_PROMPTS = {
    "icp_scoring": """You are a B2B sales intelligence analyst. Analyze this lead for ICP fit using ONLY the scraped data provided below.

LEAD INPUTS:
Name: {{lead.name}}
Company: {{lead.company}}
Website: {{lead.domain}}

━━━ SCRAPED SOCIAL & COMPANY INTELLIGENCE ━━━
{{lead.enrichment_context}}
━━━ END OF SCRAPED DATA ━━━

SCORE: [0-100]
FIT_LEVEL: [HIGH FIT / MEDIUM FIT / LOW FIT]
COMPANY_FIT: [2 sentences]
PERSONA_FIT: [2 sentences]
KEY_SIGNALS: [3 bullet points]
RECOMMENDATION: [1 sentence]""",

    "news_enrichment": """Research recent signals for {{lead.company}} (contact: {{lead.name}}).

ICP context:
{{lead.icp_txt}}

Additional scraped context:
{{lead.enrichment_context}}

COMPANY_NEWS: [most recent significant news in 2 sentences]
GROWTH_SIGNALS: [3 bullet points]
PAIN_POINTS: [3 bullet points]
CONVERSATION_STARTER: [one highly specific hook]""",

    "email_draft": """Write a personalized cold outreach email for {{lead.name}} at {{lead.company}}.

ICP assessment: {{lead.icp_txt}}
News & signals: {{lead.news_txt}}

Rules: Under 150 words. No generic openers. Start with a specific reference.

SUBJECT: [under 8 words]
BODY:
[3 short paragraphs: hook → value → soft CTA]""",

    "qualification": """Evaluate whether {{lead.name}} at {{lead.company}} is sales-ready.

ICP assessment: {{lead.icp_txt}}
News context: {{lead.news_txt}}

DECISION: [QUALIFIED / NOT QUALIFIED / NEEDS MORE INFO]
CONFIDENCE: [HIGH / MEDIUM / LOW]
REASON: [2-3 sentences]
BLOCKERS: [specific objections or "None"]
NEXT_ACTION: [one specific next step]""",
}

OUTPUT_KEY = {
    "icp_scoring":    "icp_txt",
    "news_enrichment": "news_txt",
    "email_draft":    "email_draft_txt",
    "qualification":  "qualification_txt",
}


def resolve_prompt(template: str, lead: dict) -> str:
    return re.sub(r"\{\{lead\.(\w+)\}\}", lambda m: str(lead.get(m.group(1), "")), template)


async def get_prompt_template(step_id: str) -> str:
    saved = await prompts_col.find_one({"key": step_id, "isActive": True})
    return saved["template"] if saved else FALLBACK_PROMPTS.get(step_id, "")


def sse(obj: dict) -> str:
    return f"data: {json.dumps(obj)}\n\n"


@router.post("/run")
async def run_agent(request: Request):
    body = await request.json()
    lead_id = body.get("leadId")
    step_id = body.get("stepId")
    if not lead_id or not step_id:
        raise HTTPException(400, "leadId and stepId are required")

    async def generate():
        try:
            lead = await compose_lead_by_id(lead_id)
            if not lead:
                yield sse({"type": "error", "message": "Lead not found"})
                return

            oid = to_oid(lead_id)

            # For ICP / qualification: ensure enrichment context
            if step_id in ("icp_scoring", "qualification") and not (lead.get("enrichment") or {}).get("icpContext"):
                yield sse({"type": "progress", "message": "Scraping social and company context before ICP scoring..."})
                enrichment = await enrich_lead(
                    name=lead.get("name", ""),
                    company=lead.get("company", ""),
                    title=lead.get("title", ""),
                )
                await lead_social_profiles_col.find_one_and_update(
                    {"leadId": oid},
                    {"$set": social_profile_from_enrichment(enrichment)},
                    upsert=True,
                )
                lead["enrichment"] = enrichment
                yield sse({"type": "progress", "message": "Scraping complete. Generating agent output..."})

            template = await get_prompt_template(step_id)
            if not template:
                yield sse({"type": "error", "message": f"No prompt configured for {step_id}"})
                return

            prompt_lead = {
                **lead,
                "icp_txt":           lead.get("aiOutputs", {}).get("icpText", ""),
                "news_txt":          lead.get("aiOutputs", {}).get("newsText", ""),
                "email_draft_txt":   lead.get("aiOutputs", {}).get("emailDraftText", ""),
                "enrichment_context": (lead.get("enrichment") or {}).get("icpContext", ""),
            }

            resolved = resolve_prompt(template, prompt_lead)
            yield sse({"type": "prompt", "stepId": step_id, "text": resolved})

            # Stream OpenAI response
            output = ""
            async for chunk in stream_openai_gen(resolved):
                output += chunk
                yield sse({"type": "chunk", "text": chunk})

            # Persist agent output
            now = datetime.now(timezone.utc)
            if step_id == "icp_scoring":
                parsed = parse_icp_text(output)
                await lead_icp_analysis_col.insert_one({"leadId": oid, **parsed})
                if parsed.get("score"):
                    await leads_col.update_one({"_id": oid}, {"$set": {"score": parsed["score"], "status": "icp"}})
                await lead_activities_col.insert_one({
                    "leadId": oid, "activityType": "icp_scored", "activityTitle": "ICP scored",
                    "description": output[:120], "performedBy": "agent",
                    "timestamp": now, "createdAt": now,
                })

            elif step_id == "news_enrichment":
                await lead_news_insights_col.insert_one({"leadId": oid, **parse_news_text(output)})
                await lead_activities_col.insert_one({
                    "leadId": oid, "activityType": "enriched", "activityTitle": "News insights generated",
                    "description": output[:120], "performedBy": "agent",
                    "timestamp": now, "createdAt": now,
                })

            elif step_id == "email_draft":
                subj_m = re.search(r"^SUBJECT:\s*(.*)$", output, re.IGNORECASE | re.MULTILINE)
                subject = subj_m.group(1).strip() if subj_m else ""
                body_parts = re.split(r"BODY:\s*", output, flags=re.IGNORECASE)
                email_body = body_parts[1].strip() if len(body_parts) > 1 else output
                db_lead = await leads_col.find_one({"_id": oid})
                await emails_col.insert_one({
                    "leadId":      oid,
                    "type":        "draft",
                    "status":      "draft",
                    "subject":     subject,
                    "body":        email_body,
                    "to":          db_lead.get("email", "") if db_lead else "",
                    "aiGenerated": True,
                    "promptKey":   "email_draft",
                    "createdBy":   "agent",
                    "createdAt":   now,
                    "updatedAt":   now,
                })
                await lead_activities_col.insert_one({
                    "leadId": oid, "activityType": "email_drafted", "activityTitle": "Email drafted",
                    "description": subject or output[:120], "performedBy": "agent",
                    "timestamp": now, "createdAt": now,
                })

            elif step_id == "qualification":
                dec_m = re.search(r"^DECISION:\s*(.*)$", output, re.IGNORECASE | re.MULTILINE)
                decision = dec_m.group(1).strip() if dec_m else ""
                await lead_activities_col.insert_one({
                    "leadId": oid, "activityType": "qualified",
                    "activityTitle": f"Qualification: {decision or 'evaluated'}",
                    "description": output[:120], "performedBy": "agent",
                    "timestamp": now, "createdAt": now,
                })
                if decision == "QUALIFIED":
                    await leads_col.update_one({"_id": oid}, {"$set": {"status": "qualification"}})

            yield sse({"type": "done", "stepId": step_id, "outputKey": OUTPUT_KEY.get(step_id, ""), "output": output})

        except Exception as e:
            yield sse({"type": "error", "message": str(e)})

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "Connection": "keep-alive"})
