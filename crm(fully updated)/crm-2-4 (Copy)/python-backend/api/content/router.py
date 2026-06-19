from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from bson import ObjectId
from core.database import content_folders_col, content_items_col

router = APIRouter()

DEFAULT_FOLDERS = [
    {"id": "email",             "label": "Email Campaigns",   "parentId": None,    "color": "#2563EB"},
    {"id": "email-welcome",     "label": "Welcome Sequences", "parentId": "email"},
    {"id": "email-nurture",     "label": "Nurture Campaigns", "parentId": "email"},
    {"id": "email-outreach",    "label": "Outreach",          "parentId": "email"},
    {"id": "linkedin",          "label": "LinkedIn",          "parentId": None,    "color": "#0A66C2"},
    {"id": "linkedin-posts",    "label": "Posts",             "parentId": "linkedin"},
    {"id": "linkedin-articles", "label": "Articles",          "parentId": "linkedin"},
    {"id": "twitter",           "label": "Twitter / X",       "parentId": None,    "color": "#111827"},
    {"id": "twitter-posts",     "label": "Posts",             "parentId": "twitter"},
    {"id": "twitter-threads",   "label": "Threads",           "parentId": "twitter"},
    {"id": "blog",              "label": "Blog",              "parentId": None,    "color": "#7C3AED"},
    {"id": "blog-published",    "label": "Published",         "parentId": "blog"},
    {"id": "blog-drafts",       "label": "Drafts",            "parentId": "blog"},
    {"id": "case-studies",      "label": "Case Studies",      "parentId": None,    "color": "#059669"},
    {"id": "presentations",     "label": "Presentations",     "parentId": None,    "color": "#D97706"},
    {"id": "landing-pages",     "label": "Landing Pages",     "parentId": None,    "color": "#2563EB"},
]

DEFAULT_ITEMS = [
    {"id": "i1",  "title": "Welcome to Keehoo – Get Started",                        "folderId": "email-welcome",     "type": "email",        "status": "published", "channel": "Email",       "preview": "Hi {firstName}, welcome aboard! We're thrilled to have you with us. Here's everything you need to get started with Keehoo in the next 48 hours.", "tags": ["welcome", "onboarding"],           "createdAt": "2025-01-10", "updatedAt": "2025-01-15"},
    {"id": "i2",  "title": "Day 3 Nurture: Solving Your Biggest Sales Challenge",     "folderId": "email-nurture",     "type": "email",        "status": "approved",  "channel": "Email",       "preview": "Most sales teams we talk to share one frustration: too much time on admin, not enough time selling. Here's how companies like yours fixed it.",     "tags": ["nurture", "pain-point"],           "createdAt": "2025-01-18", "updatedAt": "2025-01-20"},
    {"id": "i3",  "title": "Initial Outreach – SaaS Founders (Series A)",             "folderId": "email-outreach",    "type": "email",        "status": "published", "channel": "Email",       "preview": "Hi {firstName}, I noticed {company} recently raised your Series A – congratulations.",                                                             "tags": ["outreach", "saas", "founders"],    "createdAt": "2025-02-01", "updatedAt": "2025-02-05"},
    {"id": "i4",  "title": "Why Most CRMs Fail Sales Teams (And What We Did About It)","folderId": "linkedin-articles", "type": "article",      "status": "published", "channel": "LinkedIn",    "preview": "After talking to 200+ sales leaders, the pattern was clear: CRMs are built for managers, not for the reps who actually have to use them.",          "tags": ["thought-leadership", "crm"],       "createdAt": "2025-02-10", "updatedAt": "2025-02-12"},
    {"id": "i5",  "title": "3 LinkedIn DM Templates That Actually Get Replies",        "folderId": "linkedin-posts",    "type": "post",         "status": "published", "channel": "LinkedIn",    "preview": "Most connection requests get ignored. Here are 3 templates our team uses that average a 38% reply rate.",                                           "tags": ["templates", "outreach"],           "createdAt": "2025-02-14", "updatedAt": "2025-02-14"},
    {"id": "i6",  "title": "Cold email + LinkedIn = 3x pipeline 🧵",                  "folderId": "twitter-threads",   "type": "thread",       "status": "published", "channel": "Twitter / X", "preview": "1/ We ran an experiment: same leads, cold email alone vs cold email + LinkedIn touchpoint. Results were wild.",                                     "tags": ["experiment", "pipeline"],          "createdAt": "2025-02-20", "updatedAt": "2025-02-20"},
    {"id": "i7",  "title": "AI-Powered Outreach: The Complete Guide for 2025",         "folderId": "blog-published",    "type": "blog",         "status": "published", "channel": "Blog",        "preview": "AI is reshaping how sales teams approach outreach. In this guide, we cover: what actually works, what's hype, and how to build a system that scales.", "tags": ["ai", "guide", "outreach"],        "createdAt": "2025-03-01", "updatedAt": "2025-03-05"},
    {"id": "i8",  "title": "How We 3x'd Reply Rates Using Personalisation at Scale",   "folderId": "blog-published",    "type": "blog",         "status": "published", "channel": "Blog",        "preview": "Personalisation is the difference between a 2% reply rate and a 14% reply rate.",                                                                   "tags": ["personalisation", "case-study"],   "createdAt": "2025-03-10", "updatedAt": "2025-03-12"},
    {"id": "i9",  "title": "NovaSpark Technologies – Deal Win Story",                   "folderId": "case-studies",      "type": "doc",          "status": "approved",  "channel": "Case Study",  "preview": "NovaSpark struggled with manual lead qualification taking 4 hours per rep per week. After deploying Keehoo AI, qualification time dropped to 20 minutes.", "tags": ["win", "saas", "efficiency"],      "createdAt": "2025-03-15", "updatedAt": "2025-03-18"},
    {"id": "i10", "title": "Keehoo Platform Overview – Q2 2025",                        "folderId": "presentations",     "type": "presentation", "status": "approved",  "channel": "Sales",       "preview": "Complete platform walkthrough including AI workflow demo, ICP scoring module, and ROI calculator. 24 slides.",                                        "tags": ["pitch", "demo"],                   "createdAt": "2025-04-01", "updatedAt": "2025-04-10"},
    {"id": "i11", "title": "Launch Landing Page – AI Email Automation",                 "folderId": "landing-pages",     "type": "page",         "status": "published", "channel": "Web",         "preview": "Headline: 'Stop writing emails. Start closing deals.' Hero section + feature grid + social proof + CTA. Conversion rate: 4.8%.",                     "tags": ["launch", "conversion"],            "createdAt": "2025-04-15", "updatedAt": "2025-04-20"},
    {"id": "i12", "title": "Follow-Up Sequence: No Reply in 5 Days",                   "folderId": "email-outreach",    "type": "email",        "status": "draft",     "channel": "Email",       "preview": "Hi {firstName}, just circling back on my note from last week.",                                                                                    "tags": ["follow-up", "sequence"],           "createdAt": "2025-04-22", "updatedAt": "2025-04-22"},
]


def _doc(d: dict) -> dict:
    d["_id"] = str(d["_id"])
    return d


async def _seed_if_empty():
    if await content_folders_col.count_documents({}) == 0:
        now = datetime.now(timezone.utc)
        for f in DEFAULT_FOLDERS:
            await content_folders_col.update_one(
                {"id": f["id"]}, {"$setOnInsert": {**f, "createdAt": now, "updatedAt": now}}, upsert=True
            )
    if await content_items_col.count_documents({}) == 0:
        now = datetime.now(timezone.utc)
        for item in DEFAULT_ITEMS:
            await content_items_col.update_one(
                {"id": item["id"]}, {"$setOnInsert": {**item, "createdAt": now, "updatedAt": now}}, upsert=True
            )


# ── Folders ───────────────────────────────────────────────────────────────────

@router.get("/folders")
async def list_folders():
    await _seed_if_empty()
    folders = await content_folders_col.find({}).sort("createdAt", 1).to_list(None)
    return [_doc(f) for f in folders]


@router.post("/folders", status_code=201)
async def create_folder(request: Request):
    body = await request.json()
    now = datetime.now(timezone.utc)
    folder = {
        "id":        body.get("id") or f"folder-{int(now.timestamp()*1000)}",
        "label":     body.get("label", "New Folder"),
        "parentId":  body.get("parentId"),
        "color":     body.get("color"),
        "createdAt": now,
        "updatedAt": now,
    }
    result = await content_folders_col.insert_one(folder)
    folder["_id"] = str(result.inserted_id)
    return folder


@router.patch("/folders/{folder_id}")
async def update_folder(folder_id: str, request: Request):
    body = await request.json()
    update = {k: v for k, v in body.items() if k not in ("_id", "id")}
    update["updatedAt"] = datetime.now(timezone.utc)
    result = await content_folders_col.update_one({"id": folder_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(404, "Folder not found")
    folder = await content_folders_col.find_one({"id": folder_id})
    return _doc(folder)


@router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str):
    # Delete folder and all its items
    await content_folders_col.delete_one({"id": folder_id})
    await content_items_col.delete_many({"folderId": folder_id})
    return {"ok": True}


# ── Items ─────────────────────────────────────────────────────────────────────

@router.get("/items")
async def list_items(folderId: str | None = None, status: str | None = None):
    await _seed_if_empty()
    fltr = {}
    if folderId:
        fltr["folderId"] = folderId
    if status:
        fltr["status"] = status
    items = await content_items_col.find(fltr).sort("updatedAt", -1).to_list(None)
    return [_doc(i) for i in items]


@router.post("/items", status_code=201)
async def create_item(request: Request):
    body = await request.json()
    now = datetime.now(timezone.utc)
    item = {
        "id":        body.get("id") or f"item-{int(now.timestamp()*1000)}",
        "title":     body.get("title", "Untitled"),
        "folderId":  body.get("folderId", ""),
        "type":      body.get("type", "doc"),
        "status":    body.get("status", "draft"),
        "channel":   body.get("channel", ""),
        "preview":   body.get("preview", ""),
        "body":      body.get("body", ""),
        "tags":      body.get("tags", []),
        "createdAt": body.get("createdAt") or now.strftime("%Y-%m-%d"),
        "updatedAt": now.strftime("%Y-%m-%d"),
    }
    result = await content_items_col.insert_one(item)
    item["_id"] = str(result.inserted_id)
    return item


@router.get("/items/{item_id}")
async def get_item(item_id: str):
    item = await content_items_col.find_one({"id": item_id})
    if not item:
        # fallback: try ObjectId
        try:
            item = await content_items_col.find_one({"_id": ObjectId(item_id)})
        except Exception:
            pass
    if not item:
        raise HTTPException(404, "Item not found")
    return _doc(item)


@router.put("/items/{item_id}")
@router.patch("/items/{item_id}")
async def update_item(item_id: str, request: Request):
    body = await request.json()
    update = {k: v for k, v in body.items() if k not in ("_id", "id")}
    update["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    result = await content_items_col.update_one({"id": item_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(404, "Item not found")
    item = await content_items_col.find_one({"id": item_id})
    return _doc(item)


@router.delete("/items/{item_id}")
async def delete_item(item_id: str):
    result = await content_items_col.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Item not found")
    return {"ok": True}


# ── Stats ─────────────────────────────────────────────────────────────────────

@router.get("/stats")
async def get_stats():
    await _seed_if_empty()
    total     = await content_items_col.count_documents({})
    published = await content_items_col.count_documents({"status": "published"})
    approved  = await content_items_col.count_documents({"status": "approved"})
    review    = await content_items_col.count_documents({"status": "review"})
    draft     = await content_items_col.count_documents({"status": "draft"})
    return {
        "total": total, "published": published,
        "approved": approved, "review": review, "draft": draft,
    }
