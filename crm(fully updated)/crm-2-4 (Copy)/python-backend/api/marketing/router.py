"""
Marketing module router.

Prefix: /api/marketing

Endpoints
─────────
Dashboard  GET  /dashboard/summary
Campaigns  GET POST /{id} PUT/{id} PATCH/{id} DELETE/{id}
Content    GET POST /{id} PUT/{id} DELETE/{id}
Calendar   GET POST /{id} PATCH/{id} DELETE/{id}
Timeline   GET/{campaign_id} POST
Segments   GET POST /{id} PUT/{id} DELETE/{id}
Channels   GET POST /{id} PUT/{id} DELETE/{id}
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from .models import (
    CalendarCreate, CalendarPatch,
    CampaignCreate, CampaignPatch, CampaignUpdate,
    ChannelCreate, ChannelUpdate,
    ContentCreate, ContentUpdate, ContentPatch,
    SegmentCreate, SegmentUpdate,
    TimelineCreate,
)
from .service import (
    CalendarService,
    CampaignService,
    ChannelService,
    ContentService,
    DashboardService,
    SegmentService,
    TimelineService,
    create_all_indexes,

)

router = APIRouter()


# ── Startup: indexes only ───────────────────────────────────────────────────

@router.on_event("startup")
async def _startup() -> None:
    await create_all_indexes()


# ══════════════════════════════════════════════════════════════════════════════
# Dashboard
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/dashboard/summary",
    summary="Marketing dashboard summary",
    tags=["Marketing – Dashboard"],
)
async def dashboard_summary():
    """
    Returns aggregated KPIs:
    - activeCampaigns
    - scheduledPosts
    - contentDrafts
    - leadsGenerated
    """
    return await DashboardService.summary()


# legacy alias kept for backward-compat with existing frontend
@router.get("/metrics", include_in_schema=False)
async def metrics_alias():
    return await DashboardService.summary()


# ══════════════════════════════════════════════════════════════════════════════
# Campaigns
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/campaigns",
    summary="List campaigns",
    tags=["Marketing – Campaigns"],
)
async def list_campaigns(
    status:     Optional[str] = Query(None, description="Filter by status"),
    channel:    Optional[str] = Query(None, description="Filter by channel"),
    owner:      Optional[str] = Query(None, description="Filter by owner (partial match)"),
    search:     Optional[str] = Query(None, description="Full-text search on name/description"),
    start_from: Optional[str] = Query(None, alias="startFrom", description="Start date ≥ (YYYY-MM-DD)"),
    start_to:   Optional[str] = Query(None, alias="startTo",   description="Start date ≤ (YYYY-MM-DD)"),
    skip:       int           = Query(0,    ge=0),
    limit:      int           = Query(100,  ge=1, le=500),
):
    return await CampaignService.list(
        status=status, channel=channel, owner=owner,
        search=search, start_from=start_from, start_to=start_to,
        skip=skip, limit=limit,
    )


@router.post(
    "/campaigns",
    status_code=201,
    summary="Create a campaign",
    tags=["Marketing – Campaigns"],
)
async def create_campaign(body: CampaignCreate):
    return await CampaignService.create(body.model_dump())


@router.get(
    "/campaigns/{campaign_id}",
    summary="Get a campaign by ID",
    tags=["Marketing – Campaigns"],
)
async def get_campaign(campaign_id: str):
    item = await CampaignService.get(campaign_id)
    if not item:
        raise HTTPException(404, "Campaign not found")
    return item


@router.put(
    "/campaigns/{campaign_id}",
    summary="Replace a campaign (full update)",
    tags=["Marketing – Campaigns"],
)
async def replace_campaign(campaign_id: str, body: CampaignUpdate):
    item = await CampaignService.update(campaign_id, body.model_dump())
    if not item:
        raise HTTPException(404, "Campaign not found")
    return item


@router.patch(
    "/campaigns/{campaign_id}",
    summary="Partial update a campaign",
    tags=["Marketing – Campaigns"],
)
async def patch_campaign(campaign_id: str, body: CampaignPatch):
    data = {k: v for k, v in body.model_dump().items() if v is not None}
    if not data:
        raise HTTPException(400, "No fields to update")
    item = await CampaignService.update(campaign_id, data)
    if not item:
        raise HTTPException(404, "Campaign not found")
    return item


@router.delete(
    "/campaigns/{campaign_id}",
    summary="Soft-delete a campaign",
    tags=["Marketing – Campaigns"],
)
async def delete_campaign(campaign_id: str):
    ok = await CampaignService.delete(campaign_id)
    if not ok:
        raise HTTPException(404, "Campaign not found")
    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Content Drafts
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/content",
    summary="List content drafts",
    tags=["Marketing – Content"],
)
async def list_content(
    campaign_id:  Optional[str] = Query(None, alias="campaignId"),
    content_type: Optional[str] = Query(None, alias="contentType"),
    status:       Optional[str] = Query(None),
    channel:      Optional[str] = Query(None),
    search:       Optional[str] = Query(None),
    skip:         int           = Query(0,   ge=0),
    limit:        int           = Query(100, ge=1, le=500),
):
    return await ContentService.list(
        campaign_id=campaign_id, content_type=content_type,
        status=status, channel=channel, search=search,
        skip=skip, limit=limit,
    )


@router.post(
    "/content",
    status_code=201,
    summary="Create a content draft",
    tags=["Marketing – Content"],
)
async def create_content(body: ContentCreate):
    return await ContentService.create(body.model_dump())


@router.get(
    "/content/{content_id}",
    summary="Get a content draft by ID",
    tags=["Marketing – Content"],
)
async def get_content(content_id: str):
    item = await ContentService.get(content_id)
    if not item:
        raise HTTPException(404, "Content not found")
    return item


@router.put(
    "/content/{content_id}",
    summary="Replace a content draft (full update)",
    tags=["Marketing – Content"],
)
async def replace_content(content_id: str, body: ContentUpdate):
    item = await ContentService.update(content_id, body.model_dump())
    if not item:
        raise HTTPException(404, "Content not found")
    return item


@router.patch(
    "/content/{content_id}",
    summary="Partial update a content draft",
    tags=["Marketing – Content"],
)
async def patch_content(content_id: str, body: ContentPatch):
    data = {k: v for k, v in body.model_dump().items() if v is not None}
    if not data:
        raise HTTPException(400, "No fields to update")
    item = await ContentService.update(content_id, data)
    if not item:
        raise HTTPException(404, "Content not found")
    return item


@router.delete(
    "/content/{content_id}",
    summary="Soft-delete a content draft",
    tags=["Marketing – Content"],
)
async def delete_content(content_id: str):
    ok = await ContentService.delete(content_id)
    if not ok:
        raise HTTPException(404, "Content not found")
    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Posting Calendar
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/calendar",
    summary="List posting calendar entries",
    tags=["Marketing – Calendar"],
)
async def list_calendar(
    campaign_id:    Optional[str] = Query(None, alias="campaignId"),
    status:         Optional[str] = Query(None),
    channel:        Optional[str] = Query(None),
    platform:       Optional[str] = Query(None),
    scheduled_from: Optional[str] = Query(None, alias="scheduledFrom"),
    scheduled_to:   Optional[str] = Query(None, alias="scheduledTo"),
    skip:           int           = Query(0,   ge=0),
    limit:          int           = Query(100, ge=1, le=500),
):
    return await CalendarService.list(
        campaign_id=campaign_id, status=status, channel=channel,
        platform=platform, scheduled_from=scheduled_from,
        scheduled_to=scheduled_to, skip=skip, limit=limit,
    )


@router.post(
    "/calendar",
    status_code=201,
    summary="Schedule a post",
    tags=["Marketing – Calendar"],
)
async def create_calendar(body: CalendarCreate):
    return await CalendarService.create(body.model_dump())


@router.get(
    "/calendar/{calendar_id}",
    summary="Get a calendar entry by ID",
    tags=["Marketing – Calendar"],
)
async def get_calendar(calendar_id: str):
    item = await CalendarService.get(calendar_id)
    if not item:
        raise HTTPException(404, "Calendar entry not found")
    return item


@router.patch(
    "/calendar/{calendar_id}",
    summary="Patch a calendar entry (status, scheduledAt, publishedAt)",
    tags=["Marketing – Calendar"],
)
async def patch_calendar(calendar_id: str, body: CalendarPatch):
    data = {k: v for k, v in body.model_dump().items() if v is not None}
    if not data:
        raise HTTPException(400, "No fields to update")
    item = await CalendarService.patch(calendar_id, data)
    if not item:
        raise HTTPException(404, "Calendar entry not found")
    return item


@router.delete(
    "/calendar/{calendar_id}",
    summary="Soft-delete a calendar entry",
    tags=["Marketing – Calendar"],
)
async def delete_calendar(calendar_id: str):
    ok = await CalendarService.delete(calendar_id)
    if not ok:
        raise HTTPException(404, "Calendar entry not found")
    return {"ok": True}


# legacy alias
@router.get("/posts", include_in_schema=False)
async def posts_alias(skip: int = 0, limit: int = 100):
    return await CalendarService.list(skip=skip, limit=limit)

@router.post("/posts", status_code=201, include_in_schema=False)
async def create_post_alias(body: CalendarCreate):
    return await CalendarService.create(body.model_dump())

@router.delete("/posts/{post_id}", include_in_schema=False)
async def delete_post_alias(post_id: str):
    ok = await CalendarService.delete(post_id)
    if not ok:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Campaign Timeline
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/timeline",
    summary="List all timeline events (optionally filtered by campaignId)",
    tags=["Marketing – Timeline"],
)
async def list_timeline_all(
    campaign_id: Optional[str] = Query(None, alias="campaignId"),
    skip:        int           = Query(0,  ge=0),
    limit:       int           = Query(50, ge=1, le=200),
):
    return await TimelineService.list_by_campaign(
        campaign_id=campaign_id, skip=skip, limit=limit
    )


@router.get(
    "/timeline/{campaign_id}",
    summary="List timeline events for a specific campaign",
    tags=["Marketing – Timeline"],
)
async def list_timeline_by_campaign(
    campaign_id: str,
    skip:  int = Query(0,  ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    return await TimelineService.list_by_campaign(
        campaign_id=campaign_id, skip=skip, limit=limit
    )


@router.post(
    "/timeline",
    status_code=201,
    summary="Create a timeline event",
    tags=["Marketing – Timeline"],
)
async def create_timeline(body: TimelineCreate):
    return await TimelineService.create(body.model_dump())


# ══════════════════════════════════════════════════════════════════════════════
# Audience Segments
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/segments",
    summary="List audience segments",
    tags=["Marketing – Segments"],
)
async def list_segments(
    search: Optional[str] = Query(None),
    skip:   int           = Query(0,   ge=0),
    limit:  int           = Query(100, ge=1, le=500),
):
    return await SegmentService.list(search=search, skip=skip, limit=limit)


@router.post(
    "/segments",
    status_code=201,
    summary="Create an audience segment",
    tags=["Marketing – Segments"],
)
async def create_segment(body: SegmentCreate):
    return await SegmentService.create(body.model_dump())


@router.get(
    "/segments/{segment_id}",
    summary="Get an audience segment by ID",
    tags=["Marketing – Segments"],
)
async def get_segment(segment_id: str):
    item = await SegmentService.get(segment_id)
    if not item:
        raise HTTPException(404, "Segment not found")
    return item


@router.put(
    "/segments/{segment_id}",
    summary="Update an audience segment",
    tags=["Marketing – Segments"],
)
async def update_segment(segment_id: str, body: SegmentUpdate):
    item = await SegmentService.update(segment_id, body.model_dump())
    if not item:
        raise HTTPException(404, "Segment not found")
    return item


@router.delete(
    "/segments/{segment_id}",
    summary="Soft-delete an audience segment",
    tags=["Marketing – Segments"],
)
async def delete_segment(segment_id: str):
    ok = await SegmentService.delete(segment_id)
    if not ok:
        raise HTTPException(404, "Segment not found")
    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Social Channels
# ══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/channels",
    summary="List connected social channels",
    tags=["Marketing – Channels"],
)
async def list_channels(
    status:       Optional[str] = Query(None),
    channel_type: Optional[str] = Query(None, alias="type"),
    skip:         int           = Query(0,   ge=0),
    limit:        int           = Query(100, ge=1, le=500),
):
    return await ChannelService.list(
        status=status, channel_type=channel_type, skip=skip, limit=limit
    )


@router.post(
    "/channels",
    status_code=201,
    summary="Add a social channel",
    tags=["Marketing – Channels"],
)
async def create_channel(body: ChannelCreate):
    return await ChannelService.create(body.model_dump())


@router.get(
    "/channels/{channel_id}",
    summary="Get a social channel by ID",
    tags=["Marketing – Channels"],
)
async def get_channel(channel_id: str):
    item = await ChannelService.get(channel_id)
    if not item:
        raise HTTPException(404, "Channel not found")
    return item


@router.put(
    "/channels/{channel_id}",
    summary="Update a social channel",
    tags=["Marketing – Channels"],
)
async def update_channel(channel_id: str, body: ChannelUpdate):
    item = await ChannelService.update(channel_id, body.model_dump())
    if not item:
        raise HTTPException(404, "Channel not found")
    return item


@router.delete(
    "/channels/{channel_id}",
    summary="Soft-delete a social channel",
    tags=["Marketing – Channels"],
)
async def delete_channel(channel_id: str):
    ok = await ChannelService.delete(channel_id)
    if not ok:
        raise HTTPException(404, "Channel not found")
    return {"ok": True}
