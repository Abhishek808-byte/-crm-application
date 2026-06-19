"""Repository layer — thin async wrappers over Motor collections."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from core.database import (
    marketing_campaigns_col,
    marketing_calendar_col,
    marketing_channels_col,
    marketing_content_col,
    marketing_segments_col,
    marketing_timeline_col,
)
from core.utils import doc, docs, to_oid

_now = lambda: datetime.now(timezone.utc)
_active = {"isDeleted": {"$ne": True}}


def _merge(base: dict, extra: dict) -> dict:
    return {**base, **extra}


# ── Base repository ───────────────────────────────────────────────────────────

class BaseRepository:
    col = None  # override in subclass

    # ── Index creation ────────────────────────────────────────────────────────

    @classmethod
    async def create_indexes(cls) -> None:
        pass  # each subclass overrides

    # ── Read ──────────────────────────────────────────────────────────────────

    @classmethod
    async def find_all(
        cls,
        filters: dict[str, Any] | None = None,
        skip: int = 0,
        limit: int = 100,
        sort_field: str = "createdAt",
        sort_dir: int = -1,
    ) -> list[dict]:
        q = _merge(_active, filters or {})
        cursor = (
            cls.col.find(q)
            .sort(sort_field, sort_dir)
            .skip(skip)
            .limit(limit)
        )
        return docs(await cursor.to_list(None))

    @classmethod
    async def count(cls, filters: dict[str, Any] | None = None) -> int:
        return await cls.col.count_documents(_merge(_active, filters or {}))

    @classmethod
    async def find_one(cls, id: str) -> dict | None:
        oid = to_oid(id)
        if not oid:
            return None
        return doc(await cls.col.find_one(_merge(_active, {"_id": oid})))

    # ── Write ─────────────────────────────────────────────────────────────────

    @classmethod
    async def create(cls, data: dict) -> dict:
        data["createdAt"] = _now()
        data["updatedAt"] = _now()
        data.setdefault("isDeleted", False)
        result = await cls.col.insert_one(data)
        return doc(await cls.col.find_one({"_id": result.inserted_id}))

    @classmethod
    async def update(cls, id: str, data: dict) -> dict | None:
        oid = to_oid(id)
        if not oid:
            return None
        data["updatedAt"] = _now()
        item = await cls.col.find_one_and_update(
            {"_id": oid}, {"$set": data}, return_document=True
        )
        return doc(item)

    @classmethod
    async def delete(cls, id: str) -> bool:
        oid = to_oid(id)
        if not oid:
            return False
        result = await cls.col.update_one(
            {"_id": oid}, {"$set": {"isDeleted": True, "updatedAt": _now()}}
        )
        return result.modified_count > 0


# ── Campaign repository ───────────────────────────────────────────────────────

class CampaignRepository(BaseRepository):
    col = marketing_campaigns_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("status")
        await cls.col.create_index("channel")
        await cls.col.create_index("owner")
        await cls.col.create_index("createdAt")
        await cls.col.create_index("isDeleted")
        await cls.col.create_index([("name", "text"), ("description", "text")])

    @classmethod
    async def find_all(
        cls,
        status: str | None = None,
        channel: str | None = None,
        owner: str | None = None,
        search: str | None = None,
        start_from: str | None = None,
        start_to: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[dict]:
        q: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if status:
            q["status"] = status
        if channel:
            q["channel"] = channel
        if owner:
            q["owner"] = {"$regex": owner, "$options": "i"}
        if search:
            q["$text"] = {"$search": search}
        if start_from or start_to:
            date_q: dict = {}
            if start_from:
                date_q["$gte"] = start_from
            if start_to:
                date_q["$lte"] = start_to
            q["startDate"] = date_q
        cursor = cls.col.find(q).sort("createdAt", -1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))

    @classmethod
    async def count_by_status(cls, status: str) -> int:
        return await cls.col.count_documents({"status": status, "isDeleted": {"$ne": True}})

    @classmethod
    async def sum_leads_generated(cls) -> int:
        pipeline = [
            {"$match": {"isDeleted": {"$ne": True}}},
            {"$group": {"_id": None, "total": {"$sum": "$generatedLeads"}}},
        ]
        result = await cls.col.aggregate(pipeline).to_list(1)
        return result[0]["total"] if result else 0

    @classmethod
    async def create(cls, data: dict) -> dict:
        data.setdefault("generatedLeads", 0)
        return await super().create(data)


# ── Content repository ────────────────────────────────────────────────────────

class ContentRepository(BaseRepository):
    col = marketing_content_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("campaignId")
        await cls.col.create_index("status")
        await cls.col.create_index("contentType")
        await cls.col.create_index("channel")
        await cls.col.create_index("createdAt")
        await cls.col.create_index("isDeleted")
        await cls.col.create_index([("title", "text"), ("body", "text")])

    @classmethod
    async def find_all(
        cls,
        campaign_id: str | None = None,
        content_type: str | None = None,
        status: str | None = None,
        channel: str | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[dict]:
        q: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if campaign_id:
            oid = to_oid(campaign_id)
            q["campaignId"] = oid or campaign_id
        if content_type:
            q["contentType"] = content_type
        if status:
            q["status"] = status
        if channel:
            q["channel"] = channel
        if search:
            q["$text"] = {"$search": search}
        cursor = cls.col.find(q).sort("type", 1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))

    @classmethod
    async def count_by_status(cls, status: str) -> int:
        return await cls.col.count_documents({"status": status, "isDeleted": {"$ne": True}})


# ── Calendar repository ───────────────────────────────────────────────────────

class CalendarRepository(BaseRepository):
    col = marketing_calendar_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("campaignId")
        await cls.col.create_index("contentId")
        await cls.col.create_index("status")
        await cls.col.create_index("channel")
        await cls.col.create_index("scheduledAt")
        await cls.col.create_index("isDeleted")

    @classmethod
    async def find_all(
        cls,
        campaign_id: str | None = None,
        status: str | None = None,
        channel: str | None = None,
        platform: str | None = None,
        scheduled_from: str | None = None,
        scheduled_to: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[dict]:
        q: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if campaign_id:
            oid = to_oid(campaign_id)
            q["campaignId"] = oid or campaign_id
        if status:
            q["status"] = status
        if channel:
            q["channel"] = channel
        if platform:
            q["platform"] = platform
        if scheduled_from or scheduled_to:
            date_q: dict = {}
            if scheduled_from:
                date_q["$gte"] = scheduled_from
            if scheduled_to:
                date_q["$lte"] = scheduled_to
            q["scheduledAt"] = date_q
        cursor = cls.col.find(q).sort("scheduledAt", 1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))

    @classmethod
    async def count_by_status(cls, status: str) -> int:
        return await cls.col.count_documents({"status": status, "isDeleted": {"$ne": True}})


# ── Timeline repository ───────────────────────────────────────────────────────

class TimelineRepository(BaseRepository):
    col = marketing_timeline_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("campaignId")
        await cls.col.create_index("eventType")
        await cls.col.create_index("createdAt")

    @classmethod
    async def find_by_campaign(
        cls,
        campaign_id: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> list[dict]:
        q: dict[str, Any] = {}
        if campaign_id:
            oid = to_oid(campaign_id)
            q["campaignId"] = oid or campaign_id
        cursor = cls.col.find(q).sort("createdAt", -1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))

    @classmethod
    async def create(cls, data: dict) -> dict:
        data["createdAt"] = _now()
        data.setdefault("isDeleted", False)
        result = await cls.col.insert_one(data)
        return doc(await cls.col.find_one({"_id": result.inserted_id}))


# ── Segment repository ────────────────────────────────────────────────────────

class SegmentRepository(BaseRepository):
    col = marketing_segments_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("createdAt")
        await cls.col.create_index("isDeleted")
        await cls.col.create_index([("name", "text"), ("description", "text")])

    @classmethod
    async def find_all(
        cls,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[dict]:
        q: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if search:
            q["$text"] = {"$search": search}
        cursor = cls.col.find(q).sort("createdAt", -1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))


# ── Channel repository ────────────────────────────────────────────────────────

class ChannelRepository(BaseRepository):
    col = marketing_channels_col

    @classmethod
    async def create_indexes(cls) -> None:
        await cls.col.create_index("type")
        await cls.col.create_index("status")
        await cls.col.create_index("createdAt")
        await cls.col.create_index("isDeleted")

    @classmethod
    async def find_all(
        cls,
        status: str | None = None,
        channel_type: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[dict]:
        q: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if status:
            q["status"] = status
        if channel_type:
            q["type"] = channel_type
        cursor = cls.col.find(q).sort("createdAt", -1).skip(skip).limit(limit)
        return docs(await cursor.to_list(None))
