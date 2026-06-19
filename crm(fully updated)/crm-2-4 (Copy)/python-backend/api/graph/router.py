from fastapi import APIRouter, HTTPException
from bson import ObjectId
from core.database import leads_col

router = APIRouter()

STAGE_COLORS = {
    "crm":           "#6D28D9",
    "icp":           "#4F46E5",
    "qualification": "#0284C7",
    "email_review":  "#B45309",
    "response":      "#059669",
    "demo":          "#1D4ED8",
    "won":           "#047857",
    "disqualified":  "#B91C1C",
}

STAGE_LABELS = {
    "crm":           "CRM Only",
    "icp":           "ICP Scored",
    "qualification": "Qualification",
    "email_review":  "Email Review",
    "response":      "Response",
    "demo":          "Demo",
    "won":           "Won",
    "disqualified":  "Disqualified",
}

STAGE_ORDER = ["crm", "icp", "qualification", "email_review", "response", "demo", "won", "disqualified"]

CONTACT_FILL_COLORS = [
    "#818cf8", "#a78bfa", "#60a5fa", "#34d399",
    "#fbbf24", "#f87171", "#38bdf8", "#f472b6",
]


def _contact_fill(name: str) -> str:
    if not name:
        return CONTACT_FILL_COLORS[0]
    return CONTACT_FILL_COLORS[ord(name[0]) % len(CONTACT_FILL_COLORS)]


# ─── Full CRM graph (all leads) ───────────────────────────────────────────────
@router.get("/")
async def get_graph():
    """
    Return hierarchical graph data for the D3 force-directed graph.
    Level 1: root CRM node
    Level 2: one node per stage
    Level 3: one node per lead under its stage
    """
    leads = await leads_col.find(
        {},
        {
            "_id": 1, "name": 1, "company": 1, "title": 1,
            "status": 1, "score": 1, "industry": 1,
            "dealValue": 1, "email": 1,
        }
    ).to_list(None)

    by_stage: dict = {}
    for lead in leads:
        stage = lead.get("status") or "crm"
        if stage not in STAGE_ORDER:
            stage = "crm"
        by_stage.setdefault(stage, []).append(lead)

    nodes = []
    links = []

    nodes.append({
        "id":           "root",
        "type":         "owner",
        "level":        1,
        "label":        "Leadflow CRM",
        "contactCount": len(leads),
    })

    for stage in STAGE_ORDER:
        stage_leads = by_stage.get(stage, [])
        if not stage_leads:
            continue

        stage_id = f"stage:{stage}"
        total_deal = 0
        for l in stage_leads:
            dv = l.get("dealValue") or ""
            try:
                import re
                total_deal += float(re.sub(r"[^0-9.]", "", str(dv)) or "0")
            except Exception:
                pass

        nodes.append({
            "id":           stage_id,
            "type":         "stage",
            "level":        2,
            "label":        STAGE_LABELS.get(stage, stage),
            "fillColor":    STAGE_COLORS.get(stage, "#6366F1"),
            "contactCount": len(stage_leads),
            "details": {
                "total_deal_value": (
                    f"${total_deal/1000:.0f}k" if total_deal >= 1000
                    else f"${total_deal:.0f}" if total_deal > 0
                    else None
                )
            },
        })

        links.append({"source": "root", "target": stage_id, "tier": 1})

        for lead in stage_leads:
            lid = str(lead["_id"])
            lead_id = f"lead:{lid}"
            name = lead.get("name") or "Unknown"

            nodes.append({
                "id":        lead_id,
                "type":      "crm_contact",
                "level":     3,
                "label":     name,
                "fullName":  name,
                "fillColor": _contact_fill(name),
                "stageId":   stage_id,
                "details": {
                    "score":    lead.get("score") or 0,
                    "account":  lead.get("company") or "",
                    "title":    lead.get("title") or "",
                    "email":    lead.get("email") or "",
                    "industry": lead.get("industry") or "",
                },
            })

            links.append({"source": stage_id, "target": lead_id, "tier": 2})

    return {"nodes": nodes, "links": links}


# ─── Solo profile graph for ONE lead (only that person's data) ────────────────
@router.get("/lead/{lead_id}")
async def get_lead_graph(lead_id: str):
    """
    Return a self-contained star/mind-map graph of a single lead's OWN data.

    Structure:
      - Centre: the lead themselves (big golden-ringed node)
      - Category hub nodes: Personal, Company, Contact Info, Pipeline, Sales
      - Leaf nodes: the actual field values for that person only

    NO other leads. NO colleagues. NO peers. Just this person's own info.
    """
    try:
        oid = ObjectId(lead_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid lead_id")

    lead = await leads_col.find_one({"_id": oid})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    lid         = str(lead["_id"])
    name        = lead.get("name") or "Unknown"
    stage_key   = lead.get("status") or "crm"
    if stage_key not in STAGE_ORDER:
        stage_key = "crm"

    stage_label = STAGE_LABELS.get(stage_key, stage_key)
    stage_color = STAGE_COLORS.get(stage_key, "#6366F1")

    nodes = []
    links = []

    # ── Centre: the person ─────────────────────────────────────────────────
    center_id = f"lead:{lid}"
    nodes.append({
        "id":       center_id,
        "type":     "person",
        "label":    name,
        "fullName": name,
        "isFocus":  True,
        "fillColor": stage_color,
        "details": {
            "name":      name,
            "title":     lead.get("title") or "",
            "company":   lead.get("company") or "",
            "stage":     stage_label,
            "icp_score": lead.get("score") or 0,
        },
    })

    # ── Helper: add category hub + leaf nodes ──────────────────────────────
    def add_category(cat_id, cat_label, cat_color, cat_icon, leaf_fields):
        valid = [(fl, fv) for fl, fv in leaf_fields if fv and str(fv).strip()]
        if not valid:
            return

        nodes.append({
            "id":        cat_id,
            "type":      "category",
            "label":     f"{cat_icon} {cat_label}",
            "fillColor": cat_color,
            "catLabel":  cat_label,
            "details":   {},
        })
        links.append({"source": center_id, "target": cat_id, "tier": 1})

        for fl, fv in valid:
            leaf_id = f"{cat_id}:{fl}"
            nodes.append({
                "id":        leaf_id,
                "type":      "attribute",
                "label":     str(fv),
                "fieldName": fl,
                "catId":     cat_id,
                "fillColor": cat_color,
                "details":   {fl: str(fv)},
            })
            links.append({"source": cat_id, "target": leaf_id, "tier": 2})

    # ── Category 1: Personal ──────────────────────────────────────────────
    add_category(
        "cat:personal", "Personal", "#7C3AED", "👤",
        [
            ("Name",     name),
            ("Title",    lead.get("title")),
            ("Location", lead.get("location")),
            ("Source",   lead.get("source")),
        ]
    )

    # ── Category 2: Company ───────────────────────────────────────────────
    add_category(
        "cat:company", "Company", "#0284C7", "🏢",
        [
            ("Company",   lead.get("company")),
            ("Domain",    lead.get("domain")),
            ("Industry",  lead.get("industry")),
            ("Employees", lead.get("employees")),
            ("Funding",   lead.get("funding")),
        ]
    )

    # ── Category 3: Contact Info ──────────────────────────────────────────
    add_category(
        "cat:contact", "Contact Info", "#059669", "✉",
        [
            ("Email", lead.get("email")),
            ("Phone", lead.get("phone")),
        ]
    )

    # ── Category 4: Pipeline ─────────────────────────────────────────────
    add_category(
        "cat:pipeline", "Pipeline", stage_color, "📊",
        [
            ("Stage",  stage_label),
            ("Score",  f"{lead.get('score') or 0}%" if lead.get("score") else None),
            ("Intent", lead.get("intent")),
            (
                "Type",
                lead.get("decisionMakerType")
                if lead.get("decisionMakerType") not in ("unknown", None, "")
                else None
            ),
            (
                "Reason",
                lead.get("disqualifyReason")
                if lead.get("disqualifyReason")
                else None
            ),
        ]
    )

    # ── Category 5: Sales ─────────────────────────────────────────────────
    add_category(
        "cat:sales", "Sales", "#D97706", "💰",
        [
            ("Deal Value", lead.get("dealValue")),
            ("Close Date", lead.get("closeDate")),
            ("Demo Date",  lead.get("demoDate")),
        ]
    )

    return {
        "focusLeadId": center_id,
        "nodes": nodes,
        "links": links,
        "meta": {
            "name":     name,
            "title":    lead.get("title") or "",
            "company":  lead.get("company") or "",
            "stage":    stage_label,
            "stageKey": stage_key,
            "score":    lead.get("score") or 0,
            "email":    lead.get("email") or "",
            "phone":    lead.get("phone") or "",
        },
    }
