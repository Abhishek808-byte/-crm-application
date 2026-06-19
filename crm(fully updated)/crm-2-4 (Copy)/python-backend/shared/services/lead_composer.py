import re
import asyncio
from datetime import datetime, timezone
from bson import ObjectId
from core.database import (
    leads_col, lead_tags_col, lead_icp_analysis_col, lead_news_insights_col,
    lead_deal_intelligence_col, emails_col, lead_social_profiles_col,
    lead_notes_col, lead_activities_col,
)
from core.utils import to_oid

LEAD_FIELDS = [
    "name", "company", "title", "email", "phone", "location", "industry",
    "domain", "avatar", "source", "score", "status", "disqualifyReason",
    "demoDate", "dealValue", "closeDate", "accountId", "decisionMakerType",
    "relationshipTags", "batchRunId", "assignedTo", "reviewedAt",
    "leadRef",   # human-readable ID e.g. KH-00001
]


def lead_core_patch(body: dict) -> dict:
    return {k: v for k, v in body.items() if k in LEAD_FIELDS and v is not None}


def parse_icp_text(raw: str) -> dict:
    score_m = re.search(r"SCORE:\s*(\d+)", raw, re.IGNORECASE)
    score   = int(score_m.group(1)) if score_m else 0

    def _get(pattern):
        m = re.search(pattern, raw, re.IGNORECASE | re.DOTALL)
        return m.group(1).strip() if m else ""

    return {
        "score":          score,
        "fitLevel":       _get(r"FIT_LEVEL:\s*(.+)"),
        "companyFit":     _get(r"COMPANY_FIT:\s*(.+)"),
        "personaFit":     _get(r"PERSONA_FIT:\s*(.+)"),
        "keySignals":     _get(r"KEY_SIGNALS:\s*([\s\S]+?)(?=RECOMMENDATION:|$)"),
        "recommendation": _get(r"RECOMMENDATION:\s*(.+)"),
        "rawText":        raw,
        "generatedAt":    datetime.now(timezone.utc),
    }


def parse_news_text(raw: str) -> dict:
    def _get(pattern):
        m = re.search(pattern, raw, re.IGNORECASE | re.DOTALL)
        return m.group(1).strip() if m else ""

    return {
        "companyNews":         _get(r"COMPANY_NEWS:\s*(.+)"),
        "growthSignals":       _get(r"GROWTH_SIGNALS:\s*([\s\S]+?)(?=PAIN_POINTS:|$)"),
        "painPoints":          _get(r"PAIN_POINTS:\s*([\s\S]+?)(?=CONVERSATION_STARTER:|$)"),
        "conversationStarter": _get(r"CONVERSATION_STARTER:\s*(.+)"),
        "rawText":             raw,
        "generatedAt":         datetime.now(timezone.utc),
    }


def enrichment_from_social_profile(sp: dict | None) -> dict | None:
    if not sp:
        return None
    return {
        "linkedinHeadline":    sp.get("linkedinHeadline", ""),
        "linkedinAbout":       sp.get("linkedinAbout", ""),
        "twitterBio":          sp.get("twitterBio", ""),
        "linkedinCompanyBio":  sp.get("linkedinCompanyBio", ""),
        "linkedinIndustry":    sp.get("linkedinIndustry", ""),
        "linkedinEmployees":   sp.get("linkedinEmployees", ""),
        "crunchbaseBio":       sp.get("crunchbaseBio", ""),
        "crunchbaseFunding":   sp.get("crunchbaseFunding", ""),
        "googleSnippets":      sp.get("googleSnippets", []),
        "newsHeadlines":       sp.get("newsHeadlines", []),
        "facebookDescription": sp.get("facebookDescription", ""),
        "icpContext":          sp.get("icpContext", ""),
        "enrichedAt":          sp.get("enrichedAt"),
        "linkedinPersonUrl":   sp.get("linkedinPersonUrl", ""),
        "linkedinCompanyUrl":  sp.get("linkedinCompanyUrl", ""),
        "twitterUrl":          sp.get("twitterUrl", ""),
    }


def social_profile_from_enrichment(enrichment: dict | None) -> dict:
    if not enrichment:
        return {}
    return {
        "linkedinCompanyUrl":  enrichment.get("linkedinCompanyUrl", ""),
        "linkedinPersonUrl":   enrichment.get("linkedinPersonUrl", ""),
        "twitterUrl":          enrichment.get("twitterUrl", ""),
        "linkedinHeadline":    enrichment.get("linkedinHeadline", ""),
        "linkedinAbout":       enrichment.get("linkedinAbout", ""),
        "twitterBio":          enrichment.get("twitterBio", ""),
        "linkedinCompanyBio":  enrichment.get("linkedinCompanyBio", ""),
        "linkedinIndustry":    enrichment.get("linkedinIndustry", ""),
        "linkedinEmployees":   enrichment.get("linkedinEmployees", ""),
        "crunchbaseBio":       enrichment.get("crunchbaseBio", ""),
        "crunchbaseFunding":   enrichment.get("crunchbaseFunding", ""),
        "googleSnippets":      enrichment.get("googleSnippets", []),
        "newsHeadlines":       enrichment.get("newsHeadlines", []),
        "facebookDescription": enrichment.get("facebookDescription", ""),
        "icpContext":          enrichment.get("icpContext", ""),
        "enrichedAt":          enrichment.get("enrichedAt") or datetime.now(timezone.utc),
    }


def _compose_lead(lead: dict, *, tags, icp_list, news_list, deal_list, email_drafts, enrichments, notes_list, acts_list) -> dict:
    lead_id = str(lead["_id"])
    my_tags    = [t["tag"] for t in tags       if str(t.get("leadId")) == lead_id]
    my_icp     = next((x for x in icp_list     if str(x.get("leadId")) == lead_id), None)
    my_news    = next((x for x in news_list     if str(x.get("leadId")) == lead_id), None)
    my_deal    = next((x for x in deal_list     if str(x.get("leadId")) == lead_id), None)
    my_email   = next((x for x in email_drafts  if str(x.get("leadId")) == lead_id), None)
    my_enrich  = next((x for x in enrichments   if str(x.get("leadId")) == lead_id), None)
    my_notes   = [x for x in notes_list         if str(x.get("leadId")) == lead_id]
    my_acts    = [x for x in acts_list           if str(x.get("leadId")) == lead_id]

    return {
        **lead,
        "leadRef":   lead.get("leadRef", ""),   # e.g. KH-00001
        "tags":      my_tags,
        "enrichment": enrichment_from_social_profile(my_enrich),
        "aiOutputs": {
            "icpText":           my_icp.get("rawText", "")   if my_icp   else "",
            "newsText":          my_news.get("rawText", "")  if my_news  else "",
            "emailDraftText":    my_email.get("body", "")    if my_email else "",
            "emailDraftSubject": my_email.get("subject", "") if my_email else "",
            "icpScore":          my_icp.get("score", 0)      if my_icp   else 0,
            "icpFitLevel":       my_icp.get("fitLevel", "")  if my_icp   else "",
        },
        "dealIntelligence": my_deal,
        "notes":      my_notes,
        "activities": my_acts,
    }


async def compose_leads(leads: list[dict]) -> list[dict]:
    if not leads:
        return []
    ids = [lead["_id"] for lead in leads]

    (
        tags, icp_list, news_list, deal_list, email_drafts, enrichments, notes_list, acts_list
    ) = await asyncio.gather(
        lead_tags_col.find({"leadId": {"$in": ids}}).to_list(None),
        lead_icp_analysis_col.find({"leadId": {"$in": ids}}).sort("generatedAt", -1).to_list(None),
        lead_news_insights_col.find({"leadId": {"$in": ids}}).sort("generatedAt", -1).to_list(None),
        lead_deal_intelligence_col.find({"leadId": {"$in": ids}}).to_list(None),
        emails_col.find({"leadId": {"$in": ids}, "type": "draft"}).sort("updatedAt", -1).to_list(None),
        lead_social_profiles_col.find({"leadId": {"$in": ids}}).to_list(None),
        lead_notes_col.find({"leadId": {"$in": ids}}).sort("createdAt", -1).to_list(None),
        lead_activities_col.find({"leadId": {"$in": ids}}).sort("timestamp", -1).to_list(None),
    )

    return [
        _compose_lead(
            lead,
            tags=tags, icp_list=icp_list, news_list=news_list,
            deal_list=deal_list, email_drafts=email_drafts, enrichments=enrichments,
            notes_list=notes_list, acts_list=acts_list,
        )
        for lead in leads
    ]


async def compose_lead_by_id(lead_id: str) -> dict | None:
    oid = to_oid(lead_id)
    if not oid:
        return None
    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        return None
    results = await compose_leads([lead])
    return results[0] if results else None


async def sync_related_lead_data(lead_id: ObjectId, body: dict) -> None:
    tasks = []

    if isinstance(body.get("tags"), list):
        tasks.append(lead_tags_col.delete_many({"leadId": lead_id}))
        for tag in body["tags"]:
            tasks.append(
                lead_tags_col.find_one_and_update(
                    {"leadId": lead_id, "tag": tag},
                    {"$set": {"leadId": lead_id, "tag": tag}},
                    upsert=True,
                )
            )

    deal_fields = ["dealValue", "employees", "funding", "intent", "demoDate", "closeDate"]
    if any(body.get(f) for f in deal_fields):
        tasks.append(
            lead_deal_intelligence_col.find_one_and_update(
                {"leadId": lead_id},
                {"$set": {
                    "estimatedDealValue": body.get("dealValue", ""),
                    "employees":          body.get("employees", ""),
                    "funding":            body.get("funding", ""),
                    "intent":             body.get("intent", "Medium"),
                    "demoDate":           body.get("demoDate"),
                    "closeDate":          body.get("closeDate"),
                }},
                upsert=True,
            )
        )

    if body.get("icpText"):
        tasks.append(lead_icp_analysis_col.insert_one({"leadId": lead_id, **parse_icp_text(body["icpText"])}))

    if body.get("newsText"):
        tasks.append(lead_news_insights_col.insert_one({"leadId": lead_id, **parse_news_text(body["newsText"])}))

    if body.get("emailDraftText") or body.get("emailDraftSubject"):
        lead = await leads_col.find_one({"_id": lead_id})
        tasks.append(
            emails_col.insert_one({
                "leadId":      lead_id,
                "type":        "draft",
                "status":      "draft",
                "subject":     body.get("emailDraftSubject", ""),
                "body":        body.get("emailDraftText", ""),
                "to":          lead.get("email", "") if lead else "",
                "aiGenerated": False,
                "promptKey":   "manual",
                "createdBy":   "user",
                "createdAt":   datetime.now(timezone.utc),
                "updatedAt":   datetime.now(timezone.utc),
            })
        )

    if tasks:
        await asyncio.gather(*tasks)
