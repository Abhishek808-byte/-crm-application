"""Service layer — business logic and orchestration."""
from __future__ import annotations

from .repository import (
    CalendarRepository,
    CampaignRepository,
    ChannelRepository,
    ContentRepository,
    SegmentRepository,
    TimelineRepository,
)


# ── Campaign service ──────────────────────────────────────────────────────────

class CampaignService:

    @staticmethod
    async def list(
        status: str | None = None,
        channel: str | None = None,
        owner: str | None = None,
        search: str | None = None,
        start_from: str | None = None,
        start_to: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> dict:
        items = await CampaignRepository.find_all(
            status=status, channel=channel, owner=owner,
            search=search, start_from=start_from, start_to=start_to,
            skip=skip, limit=limit,
        )
        total = await CampaignRepository.count()
        return {"items": items, "total": total, "skip": skip, "limit": limit}

    @staticmethod
    async def get(campaign_id: str) -> dict | None:
        return await CampaignRepository.find_one(campaign_id)

    @staticmethod
    async def create(data: dict) -> dict:
        result = await CampaignRepository.create(data)
        await TimelineRepository.create({
            "campaignId": result["_id"],
            "eventType":  "campaign_created",
            "title":      "Campaign created",
            "label":      "Campaign created",
            "detail":     f"{result['name']} was created",
            "description":f"{result['name']} was created",
            "color":      "#2563EB",
        })
        return result

    @staticmethod
    async def update(campaign_id: str, data: dict) -> dict | None:
        return await CampaignRepository.update(campaign_id, data)

    @staticmethod
    async def delete(campaign_id: str) -> bool:
        return await CampaignRepository.delete(campaign_id)


# ── Content service ───────────────────────────────────────────────────────────

class ContentService:

    @staticmethod
    async def list(
        campaign_id: str | None = None,
        content_type: str | None = None,
        status: str | None = None,
        channel: str | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> dict:
        items = await ContentRepository.find_all(
            campaign_id=campaign_id, content_type=content_type,
            status=status, channel=channel, search=search,
            skip=skip, limit=limit,
        )
        total = await ContentRepository.count()
        return {"items": items, "total": total, "skip": skip, "limit": limit}

    @staticmethod
    async def get(content_id: str) -> dict | None:
        return await ContentRepository.find_one(content_id)

    @staticmethod
    async def create(data: dict) -> dict:
        return await ContentRepository.create(data)

    @staticmethod
    async def update(content_id: str, data: dict) -> dict | None:
        return await ContentRepository.update(content_id, data)

    @staticmethod
    async def delete(content_id: str) -> bool:
        return await ContentRepository.delete(content_id)


# ── Calendar service ──────────────────────────────────────────────────────────

class CalendarService:

    @staticmethod
    async def list(
        campaign_id: str | None = None,
        status: str | None = None,
        channel: str | None = None,
        platform: str | None = None,
        scheduled_from: str | None = None,
        scheduled_to: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> dict:
        items = await CalendarRepository.find_all(
            campaign_id=campaign_id, status=status, channel=channel,
            platform=platform, scheduled_from=scheduled_from,
            scheduled_to=scheduled_to, skip=skip, limit=limit,
        )
        total = await CalendarRepository.count()
        return {"items": items, "total": total, "skip": skip, "limit": limit}

    @staticmethod
    async def get(calendar_id: str) -> dict | None:
        return await CalendarRepository.find_one(calendar_id)

    @staticmethod
    async def create(data: dict) -> dict:
        result = await CalendarRepository.create(data)
        if data.get("campaignId"):
            await TimelineRepository.create({
                "campaignId": data["campaignId"],
                "eventType":  "post_scheduled",
                "title":      "Post scheduled",
                "label":      "Post scheduled",
                "detail":     f"\"{data.get('title', 'Post')}\" queued for {data.get('platform', data.get('channel', ''))}",
                "description":f"\"{data.get('title', 'Post')}\" queued",
                "color":      "#4F46E5",
            })
        return result

    @staticmethod
    async def patch(calendar_id: str, data: dict) -> dict | None:
        return await CalendarRepository.update(calendar_id, data)

    @staticmethod
    async def delete(calendar_id: str) -> bool:
        return await CalendarRepository.delete(calendar_id)


# ── Timeline service ──────────────────────────────────────────────────────────

class TimelineService:

    @staticmethod
    async def list_by_campaign(
        campaign_id: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> dict:
        items = await TimelineRepository.find_by_campaign(
            campaign_id=campaign_id, skip=skip, limit=limit
        )
        return {"items": items, "total": len(items), "skip": skip, "limit": limit}

    @staticmethod
    async def create(data: dict) -> dict:
        return await TimelineRepository.create(data)


# ── Segment service ───────────────────────────────────────────────────────────

class SegmentService:

    @staticmethod
    async def list(
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> dict:
        items = await SegmentRepository.find_all(search=search, skip=skip, limit=limit)
        total = await SegmentRepository.count()
        return {"items": items, "total": total, "skip": skip, "limit": limit}

    @staticmethod
    async def get(segment_id: str) -> dict | None:
        return await SegmentRepository.find_one(segment_id)

    @staticmethod
    async def create(data: dict) -> dict:
        return await SegmentRepository.create(data)

    @staticmethod
    async def update(segment_id: str, data: dict) -> dict | None:
        return await SegmentRepository.update(segment_id, data)

    @staticmethod
    async def delete(segment_id: str) -> bool:
        return await SegmentRepository.delete(segment_id)


# ── Channel service ───────────────────────────────────────────────────────────

class ChannelService:

    @staticmethod
    async def list(
        status: str | None = None,
        channel_type: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> dict:
        items = await ChannelRepository.find_all(
            status=status, channel_type=channel_type, skip=skip, limit=limit
        )
        total = await ChannelRepository.count()
        return {"items": items, "total": total, "skip": skip, "limit": limit}

    @staticmethod
    async def get(channel_id: str) -> dict | None:
        return await ChannelRepository.find_one(channel_id)

    @staticmethod
    async def create(data: dict) -> dict:
        return await ChannelRepository.create(data)

    @staticmethod
    async def update(channel_id: str, data: dict) -> dict | None:
        return await ChannelRepository.update(channel_id, data)

    @staticmethod
    async def delete(channel_id: str) -> bool:
        return await ChannelRepository.delete(channel_id)


# ── Dashboard service ─────────────────────────────────────────────────────────

class DashboardService:

    @staticmethod
    async def summary() -> dict:
        active_campaigns  = await CampaignRepository.count_by_status("active")
        scheduled_posts   = await CalendarRepository.count_by_status("scheduled")
        content_drafts    = await ContentRepository.count_by_status("draft")
        leads_generated   = await CampaignRepository.sum_leads_generated()
        return {
            "activeCampaigns": active_campaigns,
            "scheduledPosts":  scheduled_posts,
            "contentDrafts":   content_drafts,
            "leadsGenerated":  leads_generated,
        }


# ── Index bootstrap ───────────────────────────────────────────────────────────

async def create_all_indexes() -> None:
    await CampaignRepository.create_indexes()
    await ContentRepository.create_indexes()
    await CalendarRepository.create_indexes()
    await TimelineRepository.create_indexes()
    await SegmentRepository.create_indexes()
    await ChannelRepository.create_indexes()


