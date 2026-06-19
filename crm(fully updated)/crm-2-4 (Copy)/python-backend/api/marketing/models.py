"""Pydantic request/response schemas for the Marketing module."""
from __future__ import annotations

from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, Field


# ── Enumerations ──────────────────────────────────────────────────────────────

class CampaignStatus(str, Enum):
    draft     = "draft"
    active    = "active"
    paused    = "paused"
    completed = "completed"


class CampaignType(str, Enum):
    email   = "email"
    social  = "social"
    content = "content"
    paid    = "paid"
    multi   = "multi"


class ContentStatus(str, Enum):
    draft     = "draft"
    review    = "review"
    approved  = "approved"
    published = "published"


class CalendarStatus(str, Enum):
    scheduled = "scheduled"
    draft     = "draft"
    published = "published"
    failed    = "failed"


class ChannelStatus(str, Enum):
    active       = "active"
    inactive     = "inactive"
    disconnected = "disconnected"


# ── Campaign schemas ──────────────────────────────────────────────────────────

class CampaignCreate(BaseModel):
    name:               str
    description:        Optional[str]  = ""
    campaignType:       Optional[str]  = "email"
    channel:            str
    status:             CampaignStatus = CampaignStatus.draft
    owner:              Optional[str]  = ""
    startDate:          Optional[str]  = None
    endDate:            Optional[str]  = None
    budget:             Optional[float] = 0.0
    targetAudience:     Optional[str]  = ""
    audienceSegmentId:  Optional[str]  = None
    goal:               Optional[str]  = ""
    expectedLeads:      Optional[int]  = 0


class CampaignUpdate(CampaignCreate):
    pass


class CampaignPatch(BaseModel):
    name:               Optional[str]            = None
    description:        Optional[str]            = None
    campaignType:       Optional[str]            = None
    channel:            Optional[str]            = None
    status:             Optional[CampaignStatus] = None
    owner:              Optional[str]            = None
    startDate:          Optional[str]            = None
    endDate:            Optional[str]            = None
    budget:             Optional[float]          = None
    targetAudience:     Optional[str]            = None
    audienceSegmentId:  Optional[str]            = None
    goal:               Optional[str]            = None
    expectedLeads:      Optional[int]            = None
    generatedLeads:     Optional[int]            = None


# ── Content schemas ───────────────────────────────────────────────────────────

class ContentCreate(BaseModel):
    campaignId:   Optional[str]           = None
    title:        str
    contentType:  str
    channel:      Optional[str]           = ""
    subject:      Optional[str]           = ""
    body:         Optional[str]           = ""
    aiGenerated:  Optional[bool]          = False
    status:       ContentStatus           = ContentStatus.draft
    createdBy:    Optional[str]           = ""
    drafts:       Optional[int]           = 0


class ContentUpdate(ContentCreate):
    pass


class ContentPatch(BaseModel):
    title:       Optional[str]           = None
    contentType: Optional[str]           = None
    channel:     Optional[str]           = None
    subject:     Optional[str]           = None
    body:        Optional[str]           = None
    status:      Optional[ContentStatus] = None
    drafts:      Optional[int]           = None


# ── Calendar (Posting) schemas ────────────────────────────────────────────────

class CalendarCreate(BaseModel):
    campaignId:  Optional[str]            = None
    contentId:   Optional[str]            = None
    title:       Optional[str]            = ""
    channel:     str
    platform:    Optional[str]            = ""
    scheduledAt: str
    status:      CalendarStatus           = CalendarStatus.draft
    owner:       Optional[str]            = ""


class CalendarPatch(BaseModel):
    title:       Optional[str]            = None
    status:      Optional[CalendarStatus] = None
    scheduledAt: Optional[str]            = None
    publishedAt: Optional[str]            = None
    channel:     Optional[str]            = None
    owner:       Optional[str]            = None


# ── Timeline schemas ──────────────────────────────────────────────────────────

class TimelineCreate(BaseModel):
    campaignId:  Optional[str] = None
    eventType:   str
    title:       str
    description: Optional[str] = ""
    eventDate:   Optional[str] = None
    color:       Optional[str] = "#2563EB"
    label:       Optional[str] = ""
    detail:      Optional[str] = ""


# ── Audience Segment schemas ──────────────────────────────────────────────────

class SegmentCreate(BaseModel):
    name:                   str
    description:            Optional[str]           = ""
    filters:                Optional[dict[str, Any]] = {}
    estimatedAudienceSize:  Optional[int]           = 0


class SegmentUpdate(SegmentCreate):
    pass


class SegmentPatch(BaseModel):
    name:                  Optional[str]            = None
    description:           Optional[str]            = None
    filters:               Optional[dict[str, Any]] = None
    estimatedAudienceSize: Optional[int]            = None


# ── Social Channel schemas ────────────────────────────────────────────────────

class ChannelCreate(BaseModel):
    name:        str
    type:        str
    accountName: Optional[str]           = ""
    accountId:   Optional[str]           = ""
    status:      ChannelStatus           = ChannelStatus.active


class ChannelUpdate(ChannelCreate):
    pass


class ChannelPatch(BaseModel):
    name:        Optional[str]            = None
    type:        Optional[str]            = None
    accountName: Optional[str]            = None
    accountId:   Optional[str]            = None
    status:      Optional[ChannelStatus]  = None
