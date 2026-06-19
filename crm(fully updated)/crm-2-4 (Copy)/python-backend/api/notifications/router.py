from datetime import datetime, timezone
from fastapi import APIRouter
from core.database import lead_activities_col, emails_col, leads_col

router = APIRouter()

ACTIVITY_TEXT = {
    "email_sent":        lambda a, name: f"{name} — email sent: {a.get('description','')[:60]}",
    "email_drafted":     lambda a, name: f"Email drafted for {name}",
    "icp_scored":        lambda a, name: f"ICP analysis saved for {name}",
    "enriched":          lambda a, name: f"News signals gathered for {name}",
    "ai_kruise_update":  lambda a, name: f"AI Workflow update for {name}: {a.get('description','')[:60]}",
    "note_added":        lambda a, name: f"Note added on {name}: {a.get('description','')[:60]}",
    "created":           lambda a, name: f"Lead created: {name}",
}


def _time_ago(ts) -> str:
    if not ts:
        return ""
    if isinstance(ts, str):
        try:
            ts = datetime.fromisoformat(ts.replace("Z", "+00:00"))
        except Exception:
            return ts
    now = datetime.now(timezone.utc)
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    diff = int((now - ts).total_seconds())
    if diff < 60:
        return "just now"
    if diff < 3600:
        return f"{diff // 60}m ago"
    if diff < 86400:
        return f"{diff // 3600}h ago"
    return f"{diff // 86400}d ago"


@router.get("/")
async def get_notifications(limit: int = 30):
    """
    Build real notifications from:
    - lead_activities (email_sent, icp_scored, enriched, ai_kruise_update, note_added, created)
    - emails (recently sent)
    """
    # Fetch recent activities
    activities = await lead_activities_col.find(
        {"activityType": {"$in": list(ACTIVITY_TEXT.keys())}}
    ).sort("timestamp", -1).limit(limit).to_list(None)

    # Fetch recently sent emails
    sent_emails = await emails_col.find(
        {"status": "sent"}
    ).sort("sentAt", -1).limit(10).to_list(None)

    # Collect all lead IDs we need
    lead_ids = list({a["leadId"] for a in activities} | {e["leadId"] for e in sent_emails})
    leads = await leads_col.find({"_id": {"$in": lead_ids}}, {"name": 1}).to_list(None)
    lead_name = {str(l["_id"]): l.get("name", "Unknown") for l in leads}

    notifs = []

    # From activities
    for a in activities:
        lid = str(a.get("leadId", ""))
        name = lead_name.get(lid, "Unknown")
        atype = a.get("activityType", "")
        text_fn = ACTIVITY_TEXT.get(atype)
        if not text_fn:
            continue
        text = text_fn(a, name)
        ts = a.get("timestamp") or a.get("createdAt")
        notifs.append({
            "id":     str(a["_id"]),
            "text":   text,
            "lead":   lid,
            "leadName": name,
            "type":   atype,
            "read":   False,
            "ts":     _time_ago(ts),
            "raw_ts": ts.isoformat() if hasattr(ts, "isoformat") else str(ts or ""),
        })

    # From sent emails (deduplicate with activity entries)
    activity_lead_email = {str(a.get("leadId", "")) for a in activities if a.get("activityType") == "email_sent"}
    for em in sent_emails:
        lid = str(em.get("leadId", ""))
        if lid in activity_lead_email:
            continue  # already covered by activity
        name = lead_name.get(lid, "Unknown")
        subj = em.get("subject", "(no subject)")
        ts   = em.get("sentAt") or em.get("createdAt")
        notifs.append({
            "id":       str(em["_id"]),
            "text":     f"Email sent to {name} — \"{subj[:55]}\"",
            "lead":     lid,
            "leadName": name,
            "type":     "email_sent",
            "read":     False,
            "ts":       _time_ago(ts),
            "raw_ts":   ts.isoformat() if hasattr(ts, "isoformat") else str(ts or ""),
        })

    # Sort by raw_ts descending
    notifs.sort(key=lambda n: n["raw_ts"], reverse=True)

    return notifs[:limit]
