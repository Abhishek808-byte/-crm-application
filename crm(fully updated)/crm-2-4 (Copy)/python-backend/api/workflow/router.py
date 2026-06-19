from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from core.database import (
    leads_col, emails_col, lead_icp_analysis_col, lead_news_insights_col,
    lead_activities_col,
)
from shared.services.lead_composer import parse_icp_text, parse_news_text
from shared.services.email_sender import send_outbound_email
from core.utils import to_oid, doc

router = APIRouter()


@router.get("/{lead_id}")
async def get_workflow(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Lead not found")
    lead = await leads_col.find_one({"_id": oid}, {"name": 1, "company": 1})
    if not lead:
        raise HTTPException(404, "Lead not found")

    import asyncio
    icp, news, email = await asyncio.gather(
        lead_icp_analysis_col.find_one({"leadId": oid}, sort=[("generatedAt", -1)]),
        lead_news_insights_col.find_one({"leadId": oid}, sort=[("generatedAt", -1)]),
        emails_col.find_one({"leadId": oid}, sort=[("updatedAt", -1)]),
    )

    return {
        "leadId":      str(lead["_id"]),
        "name":        lead.get("name", ""),
        "company":     lead.get("company", ""),
        "icpText":     icp.get("rawText", "")   if icp   else "",
        "newsText":    news.get("rawText", "")   if news  else "",
        "subjectText": email.get("subject", "")  if email else "",
        "bodyText":    email.get("body", "")     if email else "",
        "sentAt":      email.get("sentAt")       if email else None,
        "aiOutputs": {
            "icpText":        icp.get("rawText", "")   if icp   else "",
            "newsText":       news.get("rawText", "")  if news  else "",
            "emailSubject":   email.get("subject", "") if email else "",
            "emailDraftText": email.get("body", "")    if email else "",
        },
    }


@router.patch("/{lead_id}")
async def save_workflow(lead_id: str, request: Request):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Lead not found")
    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        raise HTTPException(404, "Lead not found")

    body = await request.json()
    tasks = []

    if body.get("icpText"):
        tasks.append(lead_icp_analysis_col.insert_one({"leadId": oid, **parse_icp_text(body["icpText"])}))
        tasks.append(lead_activities_col.insert_one({
            "leadId": oid, "activityType": "icp_scored", "activityTitle": "ICP analysis saved",
            "description": body["icpText"][:80], "performedBy": "user",
            "timestamp": datetime.now(timezone.utc), "createdAt": datetime.now(timezone.utc),
        }))

    if body.get("newsText"):
        tasks.append(lead_news_insights_col.insert_one({"leadId": oid, **parse_news_text(body["newsText"])}))
        tasks.append(lead_activities_col.insert_one({
            "leadId": oid, "activityType": "enriched", "activityTitle": "News signals saved",
            "description": body["newsText"][:80], "performedBy": "user",
            "timestamp": datetime.now(timezone.utc), "createdAt": datetime.now(timezone.utc),
        }))

    if body.get("bodyText") or body.get("subjectText"):
        tasks.append(emails_col.insert_one({
            "leadId":      oid,
            "type":        "draft",
            "status":      "draft",
            "subject":     body.get("subjectText", ""),
            "body":        body.get("bodyText", ""),
            "to":          lead.get("email", ""),
            "aiGenerated": body.get("aiGenerated", False),
            "promptKey":   body.get("promptKey", "manual_workflow"),
            "createdBy":   body.get("createdBy", "user"),
            "createdAt":   datetime.now(timezone.utc),
            "updatedAt":   datetime.now(timezone.utc),
        }))
        tasks.append(lead_activities_col.insert_one({
            "leadId": oid, "activityType": "email_drafted", "activityTitle": "Email draft saved",
            "description": body.get("subjectText", "(no subject)"), "performedBy": "user",
            "timestamp": datetime.now(timezone.utc), "createdAt": datetime.now(timezone.utc),
        }))

    import asyncio
    await asyncio.gather(*tasks)
    return {"ok": True}


@router.post("/{lead_id}/sent")
async def mark_sent(lead_id: str, request: Request):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Lead not found")
    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        raise HTTPException(404, "Lead not found")

    body = await request.json()
    draft = await emails_col.find_one({"leadId": oid, "status": "draft"}, sort=[("updatedAt", -1)])

    email_payload = {
        "to":      lead.get("email") or body.get("to", ""),
        "subject": (draft or {}).get("subject") or body.get("subject", ""),
        "body":    (draft or {}).get("body") or body.get("body", ""),
    }
    send_result = await send_outbound_email(email_payload, provider=body.get("provider"))

    now = datetime.now(timezone.utc)
    insert = await emails_col.insert_one({
        "leadId":      oid,
        "type":        "sent",
        "status":      "sent",
        "subject":     email_payload["subject"],
        "body":        email_payload["body"],
        "from":        body.get("from", ""),
        "to":          email_payload["to"],
        "sentAt":      now,
        "aiGenerated": body.get("aiGenerated", True),
        "promptKey":   body.get("promptKey", "email_draft"),
        "sequence":    body.get("sequence", 1),
        "createdBy":   body.get("createdBy", "system"),
        "metadata": {
            "provider":        send_result.get("provider", ""),
            "providerMessage": str(send_result.get("response", {})),
        },
        "createdAt": now,
        "updatedAt": now,
    })

    await lead_activities_col.insert_one({
        "leadId":        oid,
        "activityType":  "email_sent",
        "activityTitle": "Email sent",
        "description":   email_payload.get("subject", ""),
        "performedBy":   body.get("createdBy", "system"),
        "timestamp":     now,
        "createdAt":     now,
    })

    return {"ok": True, "sentAt": now.isoformat(), "emailId": str(insert.inserted_id), "sendResult": send_result}
