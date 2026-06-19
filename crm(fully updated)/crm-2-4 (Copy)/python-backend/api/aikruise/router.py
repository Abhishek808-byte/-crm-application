"""
AI Kruise → CRM inbound webhook
=====================================
AI Kruise calls these endpoints to push status updates back into the CRM.

  POST /api/aikruise/webhook   ← main event receiver (give this URL to AI Kruise team)
  GET  /api/aikruise/events    ← audit log (debug / admin use)

Event flow:
  instance.completed  → copies AI outputs to lead.aiOutputs, advances stage to email_review
  instance.failed     → records failure on the lead
  task.created        → flags lead as awaiting human review, stores pending task ID
  task.completed      → records the reviewer's decision (approve / reject / hold)

Signature verification:
  Set AIKRUISE_WEBHOOK_SECRET in .env with the secret from the AI Kruise team.
  If the env var is empty, signature checks are skipped (useful in local dev).
"""

import hashlib
import hmac
import os
import logging
from datetime import datetime, timezone
from typing import Optional, Union, Any

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, field_validator
from core.database import leads_col, lead_activities_col, db

log = logging.getLogger("aikruise")

router = APIRouter()

# Separate collection — keeps the event audit trail independent from leads
aikruise_events_col = db["aikruise_events"]

WEBHOOK_SECRET = os.getenv("AIKRUISE_WEBHOOK_SECRET", "")
API_KEY        = os.getenv("AIKRUISE_API_KEY", "")

# CRM stage names the frontend understands
VALID_STAGES = {
    "crm", "icp", "qualification",
    "email_review", "response", "demo",
    "won", "disqualified",
}

# AI Kruise semantic statuses → nearest CRM pipeline stage
STATUS_STAGE_MAP = {
    "email_sent":      "response",
    "email_approved":  "response",
    "email_rejected":  "email_review",
    "approved":        "response",       # decision == approve → advance to response
    "rejected":        "disqualified",   # decision == reject  → disqualify
    "qualified":       "qualification",
    "demo_scheduled":  "demo",
    "won":             "won",
    "disqualified":    "disqualified",
    "completed":       "response",
    "sent":            "response",
}


def _check_api_key(authorization: str | None) -> None:
    """Raise 401 when API_KEY is configured and the header doesn't match."""
    if not API_KEY:
        return  # skip in dev
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    token = authorization.removeprefix("Bearer ").strip()
    if not hmac.compare_digest(token, API_KEY):
        raise HTTPException(status_code=401, detail="Invalid API key")


# ── Pydantic model — permissive types so AI Kruise template values never 422 ──
class LeadStatusUpdate(BaseModel):
    status:        Optional[str]           = None
    ai_score:      Optional[Any]           = None  # int | float | str → coerced to int
    tier:          Optional[str]           = None
    approved:      Optional[Any]           = None  # bool | str → coerced to bool
    email_sent_at: Optional[str]           = None
    instance_id:   Optional[str]           = None
    note:          Optional[str]           = None

    @field_validator("ai_score", mode="before")
    @classmethod
    def coerce_score(cls, v):
        if v is None:
            return None
        try:
            return int(float(str(v)))
        except (ValueError, TypeError):
            return None

    @field_validator("approved", mode="before")
    @classmethod
    def coerce_approved(cls, v):
        if v is None:
            return None
        if isinstance(v, bool):
            return v
        if isinstance(v, (int, float)):
            return bool(v)
        return str(v).strip().lower() in ("true", "1", "yes", "approve", "approved")


# ── PUT + PATCH /api/aikruise/leads/{lead_ref} ───────────────────────────────
# Accepts both methods — AI Kruise sends PUT, curl/tests may use PATCH.

@router.put("/leads/{lead_ref}")
@router.patch("/leads/{lead_ref}")
async def update_lead_status(
    lead_ref: str,
    request: Request,
    authorization: str | None = Header(default=None),
):
    """
    Update a CRM lead's status, score, tier and workflow flags.

    Authentication:  Authorization: Bearer <AIKRUISE_API_KEY>
    Lead lookup:     lead_ref path param = CRM leadRef (e.g. KH-00001)
                     Falls back to email lookup if lead_ref contains '@'.

    Field mapping
    ─────────────────────────────────────────────────────────────────
    status        → lead.status (CRM pipeline stage).
                    Accepts CRM stage names directly:
                      crm | icp | qualification | email_review |
                      response | demo | won | disqualified
                    OR AI Kruise semantic values that auto-map:
                      email_sent → response
                      qualified  → qualification
                      completed  → response
                      won / disqualified → same
    ai_score      → lead.score  (ICP score 0-100)
    tier          → lead.aiWorkflow.tier  ("Hot" | "Warm" | "Cold")
    approved      → lead.aiWorkflow.approved  (bool)
    email_sent_at → lead.aiWorkflow.emailSentAt  (ISO-8601 string)
    instance_id   → lead.aiWorkflow.instanceId  (traceability)
    note          → appended to lead_activities as an AI Kruise note
    """
    _check_api_key(authorization)

    # ── Parse body — handle any content-type / malformed JSON gracefully ──────
    raw_body = await request.body()
    log.info("AI Kruise PUT lead_ref=%s body=%s", lead_ref, raw_body.decode(errors="replace"))

    try:
        raw = await request.json()
    except Exception:
        # Fallback: try parsing the raw bytes
        import json as _json
        try:
            raw = _json.loads(raw_body)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid JSON body: {exc}")

    # Coerce to our model (validators handle string → int/bool)
    body = LeadStatusUpdate.model_validate(raw)
    log.info("Parsed body: %s", body.model_dump())

    # ── Find the lead ─────────────────────────────────────────────────────────
    if "@" in lead_ref:
        lead = await leads_col.find_one({"email": lead_ref})
    else:
        lead = await leads_col.find_one({"leadRef": lead_ref})

    if not lead:
        raise HTTPException(status_code=404, detail=f"Lead not found: {lead_ref!r}")

    lead_id = lead["_id"]
    now     = datetime.now(timezone.utc)
    update: dict = {"updatedAt": now, "aiWorkflow.updatedAt": now}

    # ── Map status ────────────────────────────────────────────────────────────
    if body.status is not None:
        stage = body.status.lower().strip()
        stage = STATUS_STAGE_MAP.get(stage, stage)
        if stage in VALID_STAGES:
            update["status"] = stage
        else:
            log.warning("Unrecognised status %r for lead %s — skipping stage update", body.status, lead_ref)

    # ── Map score ─────────────────────────────────────────────────────────────
    if body.ai_score is not None:
        update["score"] = body.ai_score

    # ── Map aiWorkflow fields ─────────────────────────────────────────────────
    if body.tier is not None:
        update["aiWorkflow.tier"] = body.tier
    if body.approved is not None:
        update["aiWorkflow.approved"] = body.approved
    if body.email_sent_at is not None:
        update["aiWorkflow.emailSentAt"] = body.email_sent_at
    if body.instance_id is not None:
        update["aiWorkflow.instanceId"] = body.instance_id

    result = await leads_col.update_one({"_id": lead_id}, {"$set": update})
    log.info("MongoDB update matched=%d modified=%d fields=%s",
             result.matched_count, result.modified_count, list(update.keys()))

    # ── Append activity log entry ─────────────────────────────────────────────
    activity_parts = []
    if body.status:
        activity_parts.append(f"Status → {update.get('status', body.status)}")
    if body.ai_score is not None:
        activity_parts.append(f"AI Score → {body.ai_score}")
    if body.tier:
        activity_parts.append(f"Tier → {body.tier}")
    if body.approved is not None:
        activity_parts.append(f"Approved → {body.approved}")
    if body.email_sent_at:
        activity_parts.append(f"Email sent at {body.email_sent_at}")

    description = body.note or (", ".join(activity_parts) if activity_parts else "AI Kruise update")

    await lead_activities_col.insert_one({
        "leadId":        lead_id,
        "activityType":  "ai_kruise_update",
        "activityTitle": "AI Kruise status update",
        "description":   description,
        "performedBy":   "ai_kruise",
        "meta":          {"instance_id": body.instance_id, "lead_ref": lead_ref},
        "timestamp":     now,
        "createdAt":     now,
    })

    return {
        "ok":      True,
        "lead_id": str(lead_id),
        "leadRef": lead.get("leadRef"),
        "email":   lead.get("email"),
        "applied": {k: v for k, v in update.items() if k not in ("updatedAt", "aiWorkflow.updatedAt")},
    }


def _verify_signature(body: bytes, signature: str) -> bool:
    """Verify X-AiKruise-Signature: sha256=<hex>  (HMAC-SHA256)."""
    if not WEBHOOK_SECRET:
        return True  # skip in dev when no secret is configured
    try:
        _, hex_sig = signature.split("=", 1)
    except ValueError:
        return False
    expected = hmac.new(WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, hex_sig)


# ── POST /api/aikruise/webhook ────────────────────────────────────────────────

@router.post("/webhook")
async def aikruise_webhook(
    request: Request,
    x_aikruise_signature: str | None = Header(default=None),
):
    """
    Receive push events from AI Kruise.

    Expected body (from integration guide §7):
    {
      "event_type":  "instance.completed",
      "instance_id": "inst_abc123",
      "workflow_id": "wf_xyz",
      "payload":     { ... event-specific fields ... }
    }

    The correlation_id (= CRM leadRef) is in payload or at the top level.
    Always returns 200 so AI Kruise does not retry on a business-logic mismatch.
    """
    body = await request.body()

    if WEBHOOK_SECRET and not _verify_signature(body, x_aikruise_signature or ""):
        raise HTTPException(status_code=401, detail="Invalid signature")

    data           = await request.json()
    event_type     = data.get("event_type", "")
    instance_id    = data.get("instance_id", "")
    workflow_id    = data.get("workflow_id", "")
    inner          = data.get("payload", {})

    # correlation_id can arrive at the top level or inside payload
    correlation_id = (
        data.get("correlation_id")
        or inner.get("correlation_id")
        or ""
    )

    now = datetime.now(timezone.utc)

    # ── Always store the raw event for audit / debugging ──────────────────────
    await aikruise_events_col.insert_one({
        "event_type":     event_type,
        "instance_id":    instance_id,
        "workflow_id":    workflow_id,
        "correlation_id": correlation_id,
        "payload":        inner,
        "received_at":    now,
    })

    # ── Find matching CRM lead by leadRef == correlation_id ───────────────────
    lead = None
    if correlation_id:
        lead = await leads_col.find_one({"leadRef": correlation_id})

    if not lead:
        # Unknown lead — still 200 so AI Kruise doesn't keep retrying
        return {
            "ok":         True,
            "matched":    False,
            "event_type": event_type,
            "note":       f"No lead found for correlation_id={correlation_id!r}",
        }

    lead_id = lead["_id"]

    # Base update — always written regardless of event type
    update: dict = {
        "aiWorkflow.lastEventType": event_type,
        "aiWorkflow.instanceId":    instance_id,
        "aiWorkflow.updatedAt":     now,
    }

    # ── instance.completed ────────────────────────────────────────────────────
    if event_type == "instance.completed":
        context = inner.get("context", {})
        update["aiWorkflow.status"] = "completed"

        # Map known AI output keys → lead.aiOutputs (what the CRM frontend reads)
        if context.get("email_draft"):
            update["aiOutputs.emailDraftText"] = context["email_draft"]
        if context.get("icp_text") or context.get("icp_score"):
            update["aiOutputs.icpText"] = context.get("icp_text") or str(context.get("icp_score", ""))
        if context.get("news_text"):
            update["aiOutputs.newsText"] = context["news_text"]

        # Advance lead stage to email_review if it's still early in the pipeline
        early_stages = {"crm", "icp", "qualification"}
        if lead.get("status") in early_stages:
            update["status"] = "email_review"

    # ── instance.failed ───────────────────────────────────────────────────────
    elif event_type == "instance.failed":
        update["aiWorkflow.status"] = "failed"
        update["aiWorkflow.error"]  = inner.get("error") or inner.get("message") or "Unknown error"

    # ── instance.cancelled ────────────────────────────────────────────────────
    elif event_type == "instance.cancelled":
        update["aiWorkflow.status"] = "cancelled"

    # ── task.created — workflow paused, human review needed ──────────────────
    elif event_type == "task.created":
        update["aiWorkflow.status"]        = "awaiting_review"
        update["aiWorkflow.pendingTaskId"] = inner.get("task_id", "")
        update["aiWorkflow.taskTitle"]     = inner.get("title", "")
        update["aiWorkflow.taskPayload"]   = inner.get("task_payload", {})

    # ── task.completed — reviewer submitted a decision ────────────────────────
    elif event_type == "task.completed":
        decision = inner.get("decision", "")
        update["aiWorkflow.status"]        = f"task_{decision}"   # e.g. task_approve
        update["aiWorkflow.decision"]      = decision
        update["aiWorkflow.comment"]       = inner.get("comment", "")
        update["aiWorkflow.actedBy"]       = inner.get("acted_by", {})
        update["aiWorkflow.pendingTaskId"] = None  # clear pending task

    await leads_col.update_one({"_id": lead_id}, {"$set": update})

    return {
        "ok":         True,
        "matched":    True,
        "lead_id":    str(lead_id),
        "event_type": event_type,
    }


# ── GET /api/aikruise/events ──────────────────────────────────────────────────

@router.get("/events")
async def list_aikruise_events(
    instance_id:    str | None = None,
    correlation_id: str | None = None,
    limit:          int = 50,
):
    """
    Return stored AI Kruise webhook events.
    Useful for debugging and verifying what AI Kruise is sending.

    Query params:
      instance_id    — filter to a specific workflow run
      correlation_id — filter to a specific CRM lead (leadRef)
      limit          — max rows (default 50)
    """
    fltr: dict = {}
    if instance_id:
        fltr["instance_id"] = instance_id
    if correlation_id:
        fltr["correlation_id"] = correlation_id

    events = (
        await aikruise_events_col
        .find(fltr)
        .sort("received_at", -1)
        .limit(limit)
        .to_list(None)
    )

    for e in events:
        e["_id"] = str(e["_id"])
        if isinstance(e.get("received_at"), datetime):
            e["received_at"] = e["received_at"].isoformat()

    return events
