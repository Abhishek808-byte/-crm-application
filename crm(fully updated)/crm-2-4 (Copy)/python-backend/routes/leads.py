from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from bson import ObjectId
from database import (
    leads_col, lead_tags_col, lead_notes_col, lead_activities_col,
    lead_deal_intelligence_col, lead_icp_analysis_col, lead_news_insights_col,
    lead_social_profiles_col, emails_col, voice_campaigns_col,
)
from services.lead_composer import compose_leads, lead_core_patch, sync_related_lead_data
from core.sequence import next_ref
from utils import to_oid, docs, doc

router = APIRouter()


@router.get("/")
async def list_leads(status: str | None = None):
    fltr = {}
    if status:
        fltr["status"] = status
    leads = await leads_col.find(fltr).sort("createdAt", -1).to_list(None)
    return docs(await compose_leads(leads))


@router.get("/{lead_id}")
async def get_lead(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        raise HTTPException(404, "Not found")
    results = await compose_leads([lead])
    return doc(results[0])


@router.post("/", status_code=201)
async def create_lead(request: Request):
    body = await request.json()
    patch = lead_core_patch(body)
    patch["createdAt"] = datetime.now(timezone.utc)
    patch["updatedAt"] = datetime.now(timezone.utc)

    result = await leads_col.insert_one(patch)
    lead_id = result.inserted_id

    await sync_related_lead_data(lead_id, body)

    await lead_deal_intelligence_col.find_one_and_update(
        {"leadId": lead_id},
        {"$setOnInsert": {"leadId": lead_id}, "$set": {
            "employees":          body.get("employees", ""),
            "funding":            body.get("funding", ""),
            "intent":             body.get("intent", "Medium"),
            "estimatedDealValue": body.get("dealValue", ""),
            "buyingStage":        body.get("status") or body.get("stage") or "crm",
            "demoDate":           body.get("demoDate"),
            "closeDate":          body.get("closeDate"),
        }},
        upsert=True,
    )

    await lead_activities_col.insert_one({
        "leadId":        lead_id,
        "activityType":  "created",
        "activityTitle": "Lead created",
        "description":   f"Source: {body['source']}" if body.get("source") else "",
        "performedBy":   "system",
        "timestamp":     datetime.now(timezone.utc),
        "createdAt":     datetime.now(timezone.utc),
    })

    lead = await leads_col.find_one({"_id": lead_id})
    results = await compose_leads([lead])
    return doc(results[0])


@router.post("/bulk", status_code=201)
async def bulk_import_leads(request: Request):
    """
    Bulk-import leads from an uploaded file.
    - Deduplicates by email (case-insensitive).
    - Returns { created: [...], duplicates: [...] }
    """
    body = await request.json()
    leads_in = body if isinstance(body, list) else body.get("leads", [])

    if not leads_in:
        raise HTTPException(400, "No leads provided")

    # Collect all emails to check for existing duplicates in one query
    emails = [l.get("email", "").strip().lower() for l in leads_in if l.get("email")]
    existing = {}
    if emails:
        async for existing_doc in leads_col.find(
            {"email": {"$in": emails}},
            {"email": 1, "leadRef": 1}
        ):
            existing[existing_doc["email"].lower()] = str(existing_doc["_id"])

    now = datetime.now(timezone.utc)
    created_docs = []
    duplicates   = []

    for lead in leads_in:
        email = (lead.get("email") or "").strip().lower()

        if email and email in existing:
            duplicates.append({"email": email, "existing_id": existing[email]})
            continue

        # Build the DB document
        patch = {
            "name":     lead.get("name") or lead.get("lead_name", ""),
            "email":    lead.get("email") or lead.get("lead_email", ""),
            "company":  lead.get("company") or lead.get("lead_company", ""),
            "title":    lead.get("title") or lead.get("lead_title", ""),
            "industry": lead.get("industry") or lead.get("lead_industry", ""),
            "source":   lead.get("source") or lead.get("lead_source", "Upload"),
            "status":   "crm",
            "score":    0,
            "leadRef":  lead.get("leadRef") or lead.get("lead_ref") or await next_ref("leads"),
            "createdAt": now,
            "updatedAt": now,
        }

        result    = await leads_col.insert_one(patch)
        lead_id   = result.inserted_id

        # Deal intelligence record
        await lead_deal_intelligence_col.find_one_and_update(
            {"leadId": lead_id},
            {"$setOnInsert": {"leadId": lead_id}, "$set": {
                "employees": "", "funding": "", "intent": "Medium",
                "buyingStage": "crm",
            }},
            upsert=True,
        )

        # Activity log
        await lead_activities_col.insert_one({
            "leadId":        lead_id,
            "activityType":  "created",
            "activityTitle": "Lead imported from file",
            "description":   f"Source: {patch['source']}",
            "performedBy":   "system",
            "timestamp":     now,
            "createdAt":     now,
        })

        if email:
            existing[email] = str(lead_id)

        saved = await leads_col.find_one({"_id": lead_id})
        composed = await compose_leads([saved])
        created_docs.append(doc(composed[0]))

    return {
        "created":    created_docs,
        "duplicates": duplicates,
        "summary": {
            "total":      len(leads_in),
            "created":    len(created_docs),
            "duplicates": len(duplicates),
        }
    }


@router.put("/{lead_id}")
async def update_lead(lead_id: str, request: Request):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()
    patch = lead_core_patch(body)
    patch["updatedAt"] = datetime.now(timezone.utc)

    lead = await leads_col.find_one_and_update(
        {"_id": oid}, {"$set": patch}, return_document=True
    )
    if not lead:
        raise HTTPException(404, "Not found")

    await sync_related_lead_data(oid, body)
    results = await compose_leads([lead])
    return doc(results[0])


@router.patch("/{lead_id}")
async def patch_lead(lead_id: str, request: Request):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()

    push = body.get("$push", {})

    if push.get("notes"):
        n = push["notes"]
        note_text = n.get("text") or n.get("note") or ""
        created_by = n.get("addedBy") or n.get("createdBy") or "user"
        await lead_notes_col.insert_one({
            "leadId":    oid,
            "note":      note_text,
            "createdBy": created_by,
            "createdAt": datetime.now(timezone.utc),
            "updatedAt": datetime.now(timezone.utc),
        })
        await lead_activities_col.insert_one({
            "leadId":        oid,
            "activityType":  "note_added",
            "activityTitle": "Note added",
            "description":   note_text[:120],
            "performedBy":   created_by,
            "timestamp":     datetime.now(timezone.utc),
            "createdAt":     datetime.now(timezone.utc),
        })

    if push.get("activities"):
        a = push["activities"]
        await lead_activities_col.insert_one({
            "leadId":        oid,
            "activityType":  a.get("type") or a.get("activityType") or "activity",
            "activityTitle": a.get("label") or a.get("activityTitle") or "",
            "description":   a.get("detail") or a.get("description") or "",
            "performedBy":   a.get("performedBy") or "system",
            "meta":          a.get("meta"),
            "timestamp":     datetime.now(timezone.utc),
            "createdAt":     datetime.now(timezone.utc),
        })

    patch = lead_core_patch(body)
    if patch:
        patch["updatedAt"] = datetime.now(timezone.utc)
        lead = await leads_col.find_one_and_update(
            {"_id": oid}, {"$set": patch}, return_document=True
        )
    else:
        lead = await leads_col.find_one({"_id": oid})

    if not lead:
        raise HTTPException(404, "Not found")

    await sync_related_lead_data(oid, body)
    results = await compose_leads([lead])
    return doc(results[0])


@router.delete("/{lead_id}")
async def delete_lead(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    import asyncio
    await asyncio.gather(
        leads_col.delete_one({"_id": oid}),
        lead_tags_col.delete_many({"leadId": oid}),
        lead_notes_col.delete_many({"leadId": oid}),
        lead_activities_col.delete_many({"leadId": oid}),
        lead_deal_intelligence_col.delete_many({"leadId": oid}),
        lead_icp_analysis_col.delete_many({"leadId": oid}),
        lead_news_insights_col.delete_many({"leadId": oid}),
        lead_social_profiles_col.delete_many({"leadId": oid}),
        emails_col.delete_many({"leadId": oid}),
        voice_campaigns_col.delete_many({"leadId": oid}),
    )
    return {"ok": True}
