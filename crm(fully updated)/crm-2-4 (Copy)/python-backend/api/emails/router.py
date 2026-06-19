from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from core.database import emails_col, lead_activities_col
from shared.services.email_sender import send_outbound_email
from core.utils import to_oid, doc, docs

router = APIRouter()


@router.get("/")
async def list_emails(leadId: str | None = None, type: str | None = None):
    fltr = {}
    if leadId:
        fltr["leadId"] = to_oid(leadId)
    if type:
        fltr["type"] = type
    items = await emails_col.find(fltr).sort("createdAt", -1).to_list(None)
    return docs(items)


@router.get("/{email_id}")
async def get_email(email_id: str):
    oid = to_oid(email_id)
    if not oid:
        raise HTTPException(404, "Not found")
    item = await emails_col.find_one({"_id": oid})
    if not item:
        raise HTTPException(404, "Not found")
    return doc(item)


@router.post("/", status_code=201)
async def create_email(request: Request):
    body = await request.json()
    now = datetime.now(timezone.utc)
    body["createdAt"] = now
    body["updatedAt"] = now
    if body.get("leadId"):
        body["leadId"] = to_oid(body["leadId"])
    result = await emails_col.insert_one(body)
    email = await emails_col.find_one({"_id": result.inserted_id})
    if email and email.get("leadId"):
        await lead_activities_col.insert_one({
            "leadId":        email["leadId"],
            "activityType":  "email_drafted",
            "activityTitle": "Email drafted",
            "description":   email.get("subject", ""),
            "performedBy":   email.get("createdBy", "system"),
            "timestamp":     now,
            "createdAt":     now,
        })
    return doc(email)


@router.patch("/{email_id}")
async def patch_email(email_id: str, request: Request):
    oid = to_oid(email_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()
    body["updatedAt"] = datetime.now(timezone.utc)
    email = await emails_col.find_one_and_update(
        {"_id": oid}, {"$set": body}, return_document=True
    )
    if not email:
        raise HTTPException(404, "Not found")
    return doc(email)


@router.post("/{email_id}/send")
async def send_email(email_id: str, request: Request):
    oid = to_oid(email_id)
    if not oid:
        raise HTTPException(404, "Not found")
    existing = await emails_col.find_one({"_id": oid})
    if not existing:
        raise HTTPException(404, "Not found")

    body = await request.json()
    send_result = await send_outbound_email(
        {
            "to":      body.get("to") or existing.get("to", ""),
            "subject": body.get("subject") or existing.get("subject", ""),
            "body":    body.get("body") or existing.get("body", ""),
        },
        provider=body.get("provider"),
    )

    now = datetime.now(timezone.utc)
    email = await emails_col.find_one_and_update(
        {"_id": oid},
        {"$set": {
            "status":    "sent",
            "sentAt":    now,
            "type":      "sent",
            "updatedAt": now,
            "metadata": {
                "provider":        send_result.get("provider", ""),
                "providerMessage": str(send_result.get("response", {})),
            },
        }},
        return_document=True,
    )
    if not email:
        raise HTTPException(404, "Not found")

    if email.get("leadId"):
        await lead_activities_col.insert_one({
            "leadId":        email["leadId"],
            "activityType":  "email_sent",
            "activityTitle": "Email sent",
            "description":   email.get("subject", ""),
            "performedBy":   body.get("createdBy", "system"),
            "timestamp":     now,
            "createdAt":     now,
        })

    result = doc(email)
    result["sendResult"] = send_result
    return result


@router.post("/{email_id}/reply")
async def reply_email(email_id: str, request: Request):
    oid = to_oid(email_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()
    reply_text = body.get("replyText", "")
    now = datetime.now(timezone.utc)

    email = await emails_col.find_one_and_update(
        {"_id": oid},
        {"$set": {"status": "replied", "repliedAt": now, "replyText": reply_text, "updatedAt": now}},
        return_document=True,
    )
    if not email:
        raise HTTPException(404, "Not found")

    if email.get("leadId"):
        await lead_activities_col.insert_one({
            "leadId":        email["leadId"],
            "activityType":  "reply_received",
            "activityTitle": "Reply received",
            "description":   reply_text[:80],
            "performedBy":   "lead",
            "timestamp":     now,
            "createdAt":     now,
        })

    return doc(email)


@router.delete("/{email_id}")
async def delete_email(email_id: str):
    oid = to_oid(email_id)
    if not oid:
        raise HTTPException(404, "Not found")
    await emails_col.delete_one({"_id": oid})
    return {"ok": True}
