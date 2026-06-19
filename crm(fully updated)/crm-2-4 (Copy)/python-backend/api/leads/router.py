from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from bson import ObjectId
from core.database import (
    leads_col, lead_tags_col, lead_notes_col, lead_activities_col,
    lead_deal_intelligence_col, lead_icp_analysis_col, lead_news_insights_col,
    lead_social_profiles_col, emails_col, voice_campaigns_col,
)
from shared.services.lead_composer import compose_leads, lead_core_patch, sync_related_lead_data
from core.utils import to_oid, docs, doc
from core.sequence import next_ref, backfill_leads

router = APIRouter()


@router.on_event("startup")
async def _bootstrap():
    # Unique index on leadRef for fast lookup and sort
    await leads_col.create_index("leadRef", unique=True, sparse=True)
    # Backfill any leads that pre-date this feature
    patched = await backfill_leads(leads_col)
    if patched:
        print(f"[leads] backfilled {patched} leads with leadRef")


@router.get("/")
async def list_leads(status: str | None = None, lead_ref: str | None = None):
    fltr = {}
    if status:
        fltr["status"] = status
    if lead_ref:
        fltr["leadRef"] = lead_ref
    leads = await leads_col.find(fltr).sort("createdAt", -1).to_list(None)
    return docs(await compose_leads(leads))


@router.get("/ref/{lead_ref}")
async def get_lead_by_ref(lead_ref: str):
    """Fetch a lead by its KH-XXXXX reference, including AI outputs and sent emails."""
    lead = await leads_col.find_one({"leadRef": lead_ref})
    if not lead:
        raise HTTPException(404, f"Lead not found: {lead_ref}")
    results  = await compose_leads([lead])
    composed = doc(results[0])
    lead_id  = lead["_id"]
    # Include sent emails
    raw_emails = await emails_col.find({"leadId": lead_id}).sort("createdAt", -1).to_list(None)
    emails_out = []
    for e in raw_emails:
        emails_out.append({
            "id":          str(e["_id"]),
            "type":        e.get("type", ""),
            "status":      e.get("status", ""),
            "subject":     e.get("subject", ""),
            "body":        e.get("body", ""),
            "to":          e.get("to", ""),
            "sentAt":      e.get("sentAt", e.get("createdAt", "")).isoformat() if hasattr(e.get("sentAt", e.get("createdAt", "")), "isoformat") else str(e.get("sentAt", e.get("createdAt", ""))),
            "aiGenerated": e.get("aiGenerated", False),
        })
    composed["emails"] = emails_out
    return composed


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


@router.post("/bulk", status_code=201)
async def bulk_create_leads(request: Request):
    body = await request.json()
    if not isinstance(body, list):
        raise HTTPException(400, "Expected a JSON array of leads")

    created = []
    duplicates = []
    now = datetime.now(timezone.utc)

    for item in body:
        email = (item.get("email") or "").strip().lower()
        if not email:
            continue

        existing = await leads_col.find_one({"email": email})
        if existing:
            duplicates.append(str(existing["_id"]))
            continue

        patch = lead_core_patch(item)
        patch["leadRef"]   = await next_ref("leads")
        patch["createdAt"] = now
        patch["updatedAt"] = now

        result = await leads_col.insert_one(patch)
        lead_id = result.inserted_id

        await lead_activities_col.insert_one({
            "leadId":        lead_id,
            "activityType":  "created",
            "activityTitle": "Lead created (bulk import)",
            "description":   f"Source: {item.get('source', 'Upload')}",
            "performedBy":   "system",
            "timestamp":     now,
            "createdAt":     now,
        })

        lead = await leads_col.find_one({"_id": lead_id})
        results = await compose_leads([lead])
        created.append(doc(results[0]))

    return {"created": created, "duplicates": duplicates}


@router.post("/", status_code=201)
async def create_lead(request: Request):
    body = await request.json()
    patch = lead_core_patch(body)
    patch["leadRef"]   = await next_ref("leads")   # e.g. KH-00001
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
        note_text  = n.get("text") or n.get("note") or ""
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


@router.get("/{lead_id}/notes")
async def get_lead_notes(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    notes = await lead_notes_col.find({"leadId": oid}).sort("createdAt", -1).to_list(None)
    return [
        {
            "id":        str(n["_id"]),
            "text":      n.get("note", ""),
            "createdBy": n.get("createdBy", "user"),
            "createdAt": n["createdAt"].isoformat() if hasattr(n.get("createdAt"), "isoformat") else str(n.get("createdAt", "")),
        }
        for n in notes
    ]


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
