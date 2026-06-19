import json
import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from core.database import leads_col, lead_social_profiles_col, lead_icp_analysis_col, lead_activities_col
from shared.scrapers.stub import enrich_lead, discover_person_by_name
from shared.services.lead_composer import (
    enrichment_from_social_profile, social_profile_from_enrichment,
    parse_icp_text, compose_lead_by_id,
)
from shared.services.openai_service import stream_openai
from core.utils import to_oid, doc

router = APIRouter()


def sse(obj: dict) -> str:
    return f"data: {json.dumps(obj)}\n\n"


@router.post("/discover")
async def discover(request: Request):
    body = await request.json()
    raw_names = body.get("names") or ([body["name"]] if body.get("name") else [])
    names = [n.strip() for n in raw_names if n.strip()]
    if not names:
        raise HTTPException(400, "names[] required")

    async def generate():
        results = []
        for name in names:
            try:
                yield sse({"type": "discovering", "name": name})

                discovered = await discover_person_by_name(name)
                company  = discovered.get("company") or name
                title    = discovered.get("title", "")
                location = discovered.get("location", "")

                lead = await leads_col.find_one({"name": name})
                if not lead:
                    ins = await leads_col.insert_one({
                        "name": name, "company": company, "title": title,
                        "location": location, "status": "crm", "source": "Discover",
                        "createdAt": datetime.now(timezone.utc),
                        "updatedAt": datetime.now(timezone.utc),
                    })
                    lead = await leads_col.find_one({"_id": ins.inserted_id})
                else:
                    upd = {}
                    if company and company != name:
                        upd["company"] = company
                    if title:
                        upd["title"] = title
                    if location:
                        upd["location"] = location
                    if upd:
                        await leads_col.update_one({"_id": lead["_id"]}, {"$set": upd})
                        lead = await leads_col.find_one({"_id": lead["_id"]})

                lead_id = lead["_id"]
                yield sse({"type": "discovered", "name": name, "company": lead.get("company"), "title": lead.get("title"), "leadId": str(lead_id)})

                progress_events = []

                def on_progress(step, data):
                    progress_events.append({"type": "enriching", "name": name, "step": step, **data})

                enrichment = await enrich_lead(name=name, company=lead.get("company", ""), title=lead.get("title", ""), on_progress=on_progress)
                for evt in progress_events:
                    yield sse(evt)

                await lead_social_profiles_col.find_one_and_update(
                    {"leadId": lead_id},
                    {"$set": social_profile_from_enrichment(enrichment)},
                    upsert=True,
                )
                yield sse({"type": "enriched", "name": name, "leadId": str(lead_id)})

                try:
                    icp_prompt = (
                        f"Analyze this B2B lead for ICP fit.\n"
                        f"Lead: {name}, {lead.get('title', '')} at {lead.get('company', '')}.\n"
                        f"Industry: {lead.get('industry', '')}\n\n"
                        f"Social/company context:\n{enrichment.get('icpContext', '')}\n\n"
                        "Output format:\nSCORE: [0-100]\nFIT_LEVEL: [HIGH FIT / MEDIUM FIT / LOW FIT]\n"
                        "COMPANY_FIT: [2 sentences]\nPERSONA_FIT: [2 sentences]\n"
                        "KEY_SIGNALS: [3 bullet points]\nRECOMMENDATION: [1 sentence]"
                    )
                    icp_chunks = []

                    def collect_chunk(chunk):
                        icp_chunks.append(chunk)

                    icp_output = await stream_openai(icp_prompt, on_chunk=collect_chunk)
                    for ch in icp_chunks:
                        yield sse({"type": "icp_chunk", "name": name, "chunk": ch})

                    parsed = parse_icp_text(icp_output)
                    await lead_icp_analysis_col.insert_one({"leadId": lead_id, **parsed})
                    if parsed.get("score"):
                        await leads_col.update_one({"_id": lead_id}, {"$set": {"score": parsed["score"], "status": "icp"}})
                    await lead_activities_col.insert_one({
                        "leadId": lead_id, "activityType": "icp_scored", "activityTitle": "ICP scored",
                        "description": icp_output[:120], "performedBy": "agent",
                        "timestamp": datetime.now(timezone.utc), "createdAt": datetime.now(timezone.utc),
                    })
                except Exception:
                    pass

                composed = await compose_lead_by_id(str(lead_id))
                fit_level = ""
                if composed and composed.get("aiOutputs", {}).get("icpText"):
                    import re
                    m = re.search(r"FIT_LEVEL:\s*(\S+)", composed["aiOutputs"]["icpText"], re.IGNORECASE)
                    fit_level = m.group(1) if m else ""

                yield sse({"type": "icp", "name": name, "leadId": str(lead_id), "score": composed.get("score", 0) if composed else 0, "fitLevel": fit_level})
                results.append({"name": name, "leadId": str(lead_id), "company": lead.get("company"), "title": lead.get("title")})

            except Exception as e:
                yield sse({"type": "error", "name": name, "message": str(e)})

        yield sse({"type": "done", "results": results})

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "Connection": "keep-alive"})


@router.post("/{lead_id}")
async def enrich(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Lead not found")
    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        raise HTTPException(404, "Lead not found")

    async def generate():
        try:
            progress_events = []

            def on_progress(step, data):
                progress_events.append({"type": "step", "step": step, **data})

            enrichment = await enrich_lead(
                name=lead.get("name", ""),
                company=lead.get("company", ""),
                title=lead.get("title", ""),
                on_progress=on_progress,
            )
            for evt in progress_events:
                yield sse(evt)

            await lead_social_profiles_col.find_one_and_update(
                {"leadId": oid},
                {"$set": social_profile_from_enrichment(enrichment)},
                upsert=True,
            )
            yield sse({"type": "done", "enrichment": enrichment})
        except Exception as e:
            yield sse({"type": "error", "message": str(e)})

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "Connection": "keep-alive"})


@router.get("/{lead_id}")
async def get_enrichment(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Lead not found")
    lead = await leads_col.find_one({"_id": oid}, {"name": 1, "company": 1})
    if not lead:
        raise HTTPException(404, "Lead not found")
    social = await lead_social_profiles_col.find_one({"leadId": oid})
    return {
        "leadId":     str(lead["_id"]),
        "name":       lead.get("name", ""),
        "company":    lead.get("company", ""),
        "enrichment": enrichment_from_social_profile(social),
    }
