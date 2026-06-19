# Leadflow CRM — Complete Technical Documentation

## Table of Contents

1. [What Is This Application](#1-what-is-this-application)
2. [Tech Stack](#2-tech-stack)
3. [Architecture Overview](#3-architecture-overview)
4. [Codebase Structure](#4-codebase-structure)
5. [Database — Collections & Schemas](#5-database--collections--schemas)
6. [Backend Modules & API Reference](#6-backend-modules--api-reference)
7. [Frontend — Pages & Components](#7-frontend--pages--components)
8. [Authentication & Security](#8-authentication--security)
9. [AI & Enrichment Workflows](#9-ai--enrichment-workflows)
10. [Integrations & External Services](#10-integrations--external-services)
11. [Environment Variables](#11-environment-variables)
12. [Lead Pipeline — Stages & Flow](#12-lead-pipeline--stages--flow)
13. [Startup & Deployment](#13-startup--deployment)
14. [API Response Formats](#14-api-response-formats)

---

## 1. What Is This Application

**Leadflow CRM** is an AI-powered Customer Relationship Management system built for B2B sales teams. It automates the entire lead-to-deal pipeline by combining social media enrichment, AI-driven ICP (Ideal Customer Profile) scoring, personalized email generation, and multi-channel marketing campaign management.

### Core Purpose

- **Ingest leads** — manually, via bulk upload, or through AI-powered discovery
- **Enrich leads** — scrape LinkedIn, Twitter, Crunchbase, Google, Facebook, and news sources
- **Score & qualify** — AI-generated ICP analysis with 0–100 score and fit level
- **Engage** — AI-drafted, hyper-personalized cold emails
- **Track pipeline** — move leads through 8 defined stages from CRM to Won/Disqualified
- **Market** — run campaigns, manage content, schedule social posts, and segment audiences
- **Analyze** — rejection rates, qualification rates, source performance, reviewer performance

### Who Uses It

Inside sales teams and growth marketers who need to prospect, qualify, and engage B2B leads at scale, with AI assistance throughout the workflow.

---

## 2. Tech Stack

### Backend

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | FastAPI | 0.115.0 | REST API + SSE streaming |
| Server | Uvicorn | 0.30.6 | ASGI server |
| Database Driver | Motor | 3.5.1 | Async MongoDB |
| Database Client | PyMongo | 4.9.1 | Sync MongoDB utilities |
| Validation | Pydantic | 2.9.2 | Request/response models |
| HTTP Client | httpx | 0.27.2 | Async external HTTP calls |
| AI — Primary | OpenAI SDK | 1.50.2 | Azure OpenAI (gpt-4o-mini) |
| AI — Secondary | Anthropic SDK | — | Claude (claude-sonnet-4) |
| Email | smtplib (stdlib) | — | Gmail / Outlook SMTP |
| Env Config | python-dotenv | 1.0.1 | .env file loading |
| Tunnel | ngrok | — | Local dev public URL |

### Frontend

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | React | 18.3.1 | UI library |
| Build Tool | Vite | 5.4.2 | Dev server & bundler |
| Visualization | D3.js | 7.9.0 | Network graph view |
| Icons | lucide-react | 1.16.0 | Icon set |
| Export | xlsx | 0.18.5 | Excel/CSV export |
| State | React hooks + localStorage | — | Client-side state |

### Database

| Component | Technology | Detail |
|---|---|---|
| Database | MongoDB Atlas | Cloud-hosted, shared cluster |
| Database Name | `leadflow` | Single database, 30+ collections |
| Connection | Motor AsyncIOMotorClient | Connection pooling, async |
| ID Format | MongoDB ObjectId + custom `leadRef` | Example: `KH-00001` |

### AI Models

| Model | Provider | Use Case |
|---|---|---|
| gpt-4o-mini | Azure OpenAI | ICP scoring, email drafting, news enrichment |
| claude-sonnet-4-20250514 | Anthropic | Alternative AI provider (fallback) |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│   React 18 + Vite (SPA)                                         │
│   Pages: Contacts, Pipeline, Marketing, Analytics, etc.          │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP + SSE
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                        API LAYER                                 │
│   FastAPI (Python 3.11+)                                        │
│   13 Router Modules — /api/leads, /api/auth, /api/agents, …    │
│   CORS: allow all (development mode)                            │
└────────────┬────────────────────────────────────┬───────────────┘
             │                                    │
             ▼                                    ▼
┌────────────────────────┐          ┌─────────────────────────────┐
│     MongoDB Atlas      │          │     External Services        │
│  Database: leadflow    │          │  • Azure OpenAI (gpt-4o-mini)│
│  30+ collections       │          │  • Anthropic Claude          │
│  Motor async driver    │          │  • Gmail / Outlook SMTP      │
└────────────────────────┘          │  • AI Kruise (webhooks)      │
                                    │  • I AM Auth Service (SSO)   │
                                    │  • ngrok (dev tunnel)        │
                                    └─────────────────────────────┘
```

### Request Flow (Standard)

```
Browser → Vite Dev Server (port 5173)
       → FastAPI (port 8001) via /api/* proxy or direct
       → MongoDB Atlas (Motor async driver)
       → Response JSON
```

### Streaming Flow (Enrich / Discover / AI Agents)

```
Browser ──SSE subscription──► FastAPI ──► AI Service (Azure OpenAI / Anthropic)
Browser ◄──chunk by chunk────────────────────────────────────────────────────────
```

---

## 4. Codebase Structure

```
crm-2-4 (Copy)/
│
├── start.sh                        # Startup script (backend + ngrok)
│
├── python-backend/                 # FastAPI backend
│   ├── main.py                     # App entry point, router registration
│   ├── database.py                 # (legacy — superseded by core/database.py)
│   ├── requirements.txt            # Python dependencies
│   ├── .env                        # Backend environment variables
│   │
│   ├── core/
│   │   ├── database.py             # MongoDB collections setup + startup logic
│   │   ├── sequence.py             # Atomic leadRef counter (KH-00001...)
│   │   └── utils.py                # ObjectId serialization helpers
│   │
│   ├── api/
│   │   ├── leads/                  # Lead CRUD, notes, activities, bulk
│   │   ├── accounts/               # Account/company management
│   │   ├── auth/                   # Email/password auth + reset
│   │   ├── workflow/               # Manual workflow state save/load
│   │   ├── enrich/                 # Social media scraping + SSE streaming
│   │   ├── emails/                 # Email draft management + SMTP send
│   │   ├── prompts/                # AI prompt template CRUD
│   │   ├── agents/                 # AI agent execution (streaming SSE)
│   │   ├── analytics/              # Pipeline metrics + CSV export
│   │   ├── batches/                # Batch queue + reviewer release
│   │   ├── products/               # Product catalog + lead interest tagging
│   │   ├── graph/                  # D3 visualization data API
│   │   ├── marketing/              # Campaigns, content, calendar, segments
│   │   ├── content/                # Content hub (folders + items)
│   │   ├── aikruise/               # Webhook receiver from AI Kruise platform
│   │   └── notifications/          # Real-time activity notification feed
│   │
│   ├── services/
│   │   ├── email_sender.py         # SMTP email sending (Gmail/Outlook/mock)
│   │   ├── openai_service.py       # Azure OpenAI streaming + non-streaming
│   │   ├── anthropic_service.py    # Anthropic Claude streaming
│   │   └── lead_composer.py        # (legacy — see shared/services)
│   │
│   └── shared/
│       ├── services/
│       │   └── lead_composer.py    # Lead enrichment composition pipeline
│       └── scrapers/
│           └── stub.py             # Enrichment scraper stubs (Playwright-ready)
│
└── frontend/                       # React + Vite frontend
    ├── index.html
    ├── vite.config.js
    ├── package.json
    ├── .env                        # Frontend environment variables
    │
    └── src/
        ├── main.jsx                # React entry point
        ├── App.jsx                 # Root component, routing, global state
        │
        ├── api/                    # API client functions (fetch wrappers)
        │   ├── Leads.api.js
        │   ├── Accounts.api.js
        │   ├── Workflow.api.js
        │   ├── Marketing.api.js
        │   ├── AiKruise.api.js
        │   ├── Analytics.api.js
        │   ├── Contacts.api.js
        │   ├── Content.api.js
        │   ├── Tasks.api.js
        │   └── Home.api.js
        │
        ├── pages/                  # Full-page views
        │   ├── Auth.jsx            # Login / Register
        │   ├── Home.jsx            # Dashboard
        │   ├── Contacts.jsx        # Lead list + graph + detail panel
        │   ├── LeadsList.jsx       # Alternate leads list
        │   ├── Tasks.jsx           # AI workflow execution UI
        │   ├── Automation.jsx      # Batch automation
        │   ├── Analytics.jsx       # Charts and metrics
        │   ├── Dashboard.jsx       # KPI overview
        │   ├── Pipeline.jsx        # Stage-based lead view
        │   ├── Marketing.jsx       # Campaign management
        │   ├── ContentHub.jsx      # Content library
        │   ├── Calendar.jsx        # Event/post calendar
        │   ├── Settings.jsx        # App configuration
        │   ├── Admin.jsx           # Admin panel
        │   ├── Approvals.jsx       # Pending approvals queue
        │   └── Profile.jsx         # User profile
        │
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.jsx     # Navigation sidebar
        │   │   ├── Topbar.jsx      # Top navigation bar
        │   │   └── MainLayout.jsx  # Page shell wrapper
        │   ├── panels/
        │   │   ├── DetailPanel.jsx         # Lead detail + AI workflow panel
        │   │   ├── Account360Panel.jsx     # 360-view of an account
        │   │   ├── NotificationsPanel.jsx  # Activity notification feed
        │   │   ├── ContactListPanel.jsx    # Contacts within an account
        │   │   └── RecordDetailView.jsx    # Generic record detail
        │   ├── modals/
        │   │   ├── AddLeadModal.jsx        # Create new lead form
        │   │   ├── BulkFollowUpModal.jsx   # Bulk follow-up actions
        │   │   ├── BulkRescheduleModal.jsx # Bulk rescheduling
        │   │   └── BulkOnePagerModal.jsx   # Bulk one-pager generation
        │   ├── toasts/
        │   │   ├── ToastStack.jsx  # Toast container
        │   │   ├── ToastItem.jsx   # Single toast notification
        │   │   └── StepTrack.jsx   # Step progress tracker
        │   ├── contacts/
        │   │   └── StagePage.jsx   # Stage-filtered contact list
        │   └── common/
        │       ├── Modal.jsx       # Reusable modal wrapper
        │       └── Atoms.jsx       # Small UI primitives (badges, buttons)
        │
        ├── lib/
        │   ├── constants.js        # Stage config, workflow templates, UI config
        │   └── utils.js            # WorkflowEngine, runBackendAgent, helpers
        │
        └── shared/
            ├── constants.js        # Shared constants
            └── utils.js            # Shared utilities
```

---

## 5. Database — Collections & Schemas

**Database**: `leadflow` on MongoDB Atlas

### 5.1 `leads` — Core Lead Records

The central collection. Every contact/prospect is a document here.

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | MongoDB document ID |
| `leadRef` | String | Human-readable ID (e.g. `KH-00001`), unique sparse index |
| `name` | String | Contact full name |
| `email` | String | Email address |
| `title` | String | Job title |
| `company` | String | Company name |
| `domain` | String | Company domain (auto-derived) |
| `phone` | String | Phone number |
| `location` | String | City/country |
| `industry` | String | Industry classification |
| `source` | String | How lead was added (Upload, Discover, Manual) |
| `avatar` | String | Profile picture URL |
| `score` | Number | ICP score 0–100 |
| `status` | String | Pipeline stage: `crm \| icp \| qualification \| email_review \| response \| demo \| won \| disqualified` |
| `disqualifyReason` | String | Rejection reason when disqualified |
| `accountId` | ObjectId | FK → `accounts` |
| `decisionMakerType` | String | `unknown \| decision_maker \| influencer` |
| `relationshipTags` | Array | Custom relationship labels |
| `batchRunId` | ObjectId | FK → `batchruns` |
| `assignedTo` | String | Assigned reviewer name |
| `reviewedAt` | DateTime | When review was completed |
| `aiOutputs` | Object | Nested AI results (see below) |
| `createdAt` | DateTime | Record creation time |
| `updatedAt` | DateTime | Last update time |

**`aiOutputs` nested object:**

| Field | Description |
|---|---|
| `icpText` | Full ICP analysis raw text from AI |
| `newsText` | Company news & signals raw text |
| `emailDraftText` | Drafted email body |
| `emailDraftSubject` | Drafted email subject line |
| `icpScore` | Parsed numeric score (0–100) |
| `icpFitLevel` | Parsed fit level: HIGH / MEDIUM / LOW |

---

### 5.2 `lead_emails` — Email Communications

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `type` | String | `draft \| sent` |
| `status` | String | Email status |
| `subject` | String | Email subject |
| `body` | String | Email body (HTML or text) |
| `to` | String | Recipient email |
| `sentAt` | DateTime | Time sent (null if draft) |
| `aiGenerated` | Boolean | Whether AI drafted it |
| `promptKey` | String | Which prompt template was used |
| `metadata` | Object | Additional metadata |

---

### 5.3 `lead_tags` — Lead Tags

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `tag` | String | Tag string |

---

### 5.4 `lead_notes` — User Notes

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `note` | String | Note text |
| `createdBy` | String | Author |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.5 `lead_activities` — Audit Trail

Every significant action on a lead generates an activity log entry.

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `activityType` | String | `created \| note_added \| icp_scored \| enriched \| email_drafted \| email_sent` |
| `activityTitle` | String | Short display title |
| `description` | String | Long-form description |
| `performedBy` | String | User/system actor |
| `timestamp` | DateTime | When it happened |
| `meta` | Object | Optional extra data |

---

### 5.6 `lead_icp_analysis` — ICP Scoring Results

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `score` | Number | ICP score 0–100 |
| `fitLevel` | String | `HIGH \| MEDIUM \| LOW` |
| `companyFit` | String | Company-level fit narrative |
| `personaFit` | String | Person-level fit narrative |
| `keySignals` | Array | Key positive signals found |
| `recommendation` | String | AI recommendation |
| `rawText` | String | Full AI output |
| `generatedAt` | DateTime | When scored |

---

### 5.7 `lead_news_insights` — News & Market Signals

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `companyNews` | String | Recent company news |
| `growthSignals` | String | Growth indicators |
| `painPoints` | String | Identified pain points |
| `conversationStarter` | String | AI-suggested icebreaker |
| `rawText` | String | Full AI output |
| `generatedAt` | DateTime | |

---

### 5.8 `lead_social_profiles` — Enrichment Data

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `linkedinHeadline` | String | LinkedIn personal headline |
| `linkedinAbout` | String | LinkedIn bio |
| `twitterBio` | String | Twitter/X bio |
| `linkedinCompanyBio` | String | Company LinkedIn bio |
| `linkedinIndustry` | String | Industry from LinkedIn |
| `linkedinEmployees` | String | Employee count from LinkedIn |
| `crunchbaseBio` | String | Crunchbase company bio |
| `crunchbaseFunding` | String | Funding information |
| `googleSnippets` | String | Google search results |
| `newsHeadlines` | String | Recent news headlines |
| `facebookDescription` | String | Facebook page description |
| `icpContext` | String | Composed context for ICP scoring |
| `linkedinPersonUrl` | String | LinkedIn profile URL |
| `linkedinCompanyUrl` | String | LinkedIn company URL |
| `twitterUrl` | String | Twitter profile URL |
| `enrichedAt` | DateTime | When enrichment ran |

---

### 5.9 `lead_deal_intelligence` — Deal Data

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `employees` | String | Company employee count |
| `funding` | String | Funding stage/amount |
| `intent` | String | `High \| Medium \| Low` |
| `estimatedDealValue` | Number | Estimated ACV/deal value |
| `buyingStage` | String | Stage in buying cycle |
| `demoDate` | DateTime | Scheduled demo |
| `closeDate` | DateTime | Expected close date |

---

### 5.10 `contactproductinterests` — Product Interest Tagging

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `productId` | ObjectId | FK → `products` |
| `level` | String | `high \| medium \| low` |
| `stage` | String | `interested` |
| `notes` | String | Notes on interest |
| `taggedBy` | String | Who tagged it |
| `updatedAt` | DateTime | |

---

### 5.11 `accounts` — Company Accounts

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | Company name |
| `domain` | String | Company domain |
| `industry` | String | Industry |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.12 `batchconfigs` — Batch Processing Configuration

| Field | Type | Description |
|---|---|---|
| `name` | String | Config name (default: `default`) |
| `batchSize` | Number | Leads per batch release |
| `dailyLimit` | Number | Max leads released per day |
| `alertThreshold` | Number | Alert when queue drops below this |
| `reviewers` | Array | List of reviewer names |
| `active` | Boolean | Whether config is active |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.13 `batchruns` — Batch Run Records

| Field | Type | Description |
|---|---|---|
| `configId` | ObjectId | FK → `batchconfigs` |
| `status` | String | `running \| completed` |
| `totalInQueue` | Number | Leads in queue at start |
| `releasedCount` | Number | How many were released |
| `scheduledCount` | Number | How many scheduled for review |
| `assignments` | Array | `[{reviewer, count}]` |
| `startedAt` | DateTime | |
| `completedAt` | DateTime | |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.14 `products` — Product Catalog

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | Product name |
| `isActive` | Boolean | Soft-delete flag |
| `createdBy` | String | Who created it |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.15 `prompts` — AI Prompt Templates

| Field | Type | Description |
|---|---|---|
| `key` | String | Unique prompt identifier (e.g. `icp_analysis`) |
| `version` | Number | Auto-incremented on update |
| `isActive` | Boolean | Soft-delete flag |
| `content` | String | The prompt text (with `{variable}` placeholders) |

---

### 5.16 `users` — User Accounts

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | Full name |
| `email` | String | Login email (unique) |
| `role` | String | `admin \| super_admin` |
| `orgName` | String | Organization name |
| `pwHash` | String | PBKDF2-SHA256 password hash |
| `salt` | String | Per-user hex salt |
| `token` | String | Current auth token |
| `createdAt` | DateTime | |
| `resetToken` | String | Password reset token |
| `resetAt` | DateTime | When reset was requested |

---

### 5.17 `marketing_campaigns` — Marketing Campaigns

| Field | Type | Description |
|---|---|---|
| `name` | String | Campaign name |
| `description` | String | Description |
| `campaignType` | String | `email \| social \| content \| paid \| multi` |
| `channel` | String | Primary channel |
| `status` | String | `draft \| active \| paused \| completed` |
| `owner` | String | Campaign owner |
| `startDate` | DateTime | |
| `endDate` | DateTime | |
| `budget` | Number | Campaign budget |
| `targetAudience` | String | Audience description |
| `audienceSegmentId` | ObjectId | FK → `marketing_segments` |
| `goal` | String | Campaign goal |
| `expectedLeads` | Number | Target lead count |
| `generatedLeads` | Number | Actual leads generated |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.18 `marketing_content` — Marketing Content Pieces

| Field | Type | Description |
|---|---|---|
| `campaignId` | ObjectId | FK → `marketing_campaigns` |
| `title` | String | Content title |
| `contentType` | String | Content category |
| `channel` | String | Delivery channel |
| `subject` | String | Email subject (if email) |
| `body` | String | Content body |
| `aiGenerated` | Boolean | Whether AI wrote it |
| `status` | String | `draft \| review \| approved \| published` |
| `createdBy` | String | Author |
| `drafts` | Array | Version history |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.19 `marketing_calendar` — Social Post Schedule

| Field | Type | Description |
|---|---|---|
| `campaignId` | ObjectId | FK → `marketing_campaigns` |
| `contentId` | ObjectId | FK → `marketing_content` |
| `title` | String | Post title |
| `channel` | String | Platform type |
| `platform` | String | Specific platform (LinkedIn, Twitter, etc.) |
| `scheduledAt` | DateTime | When to post |
| `status` | String | `scheduled \| draft \| published \| failed` |
| `owner` | String | Who owns this post |
| `publishedAt` | DateTime | Actual publish time |
| `createdAt` | DateTime | |

---

### 5.20 `marketing_segments` — Audience Segments

| Field | Type | Description |
|---|---|---|
| `name` | String | Segment name |
| `description` | String | |
| `filters` | Object | Filter criteria object |
| `estimatedAudienceSize` | Number | Estimated matching contacts |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.21 `marketing_channels` — Social Media Channels

| Field | Type | Description |
|---|---|---|
| `name` | String | Channel display name |
| `type` | String | Channel type (linkedin, twitter, etc.) |
| `accountName` | String | Connected account name |
| `accountId` | String | External account ID |
| `status` | String | `active \| inactive \| disconnected` |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.22 `marketing_timeline` — Campaign Timeline Events

| Field | Type | Description |
|---|---|---|
| `campaignId` | ObjectId | FK → `marketing_campaigns` |
| `eventType` | String | Type of milestone |
| `title` | String | Event title |
| `description` | String | Event description |
| `eventDate` | DateTime | When milestone occurs |
| `color` | String | Color for UI rendering |
| `label` | String | Short label |
| `detail` | String | Additional detail |
| `createdAt` | DateTime | |

---

### 5.23 `content_folders` — Content Hub Folder Tree

| Field | Type | Description |
|---|---|---|
| `id` | String | Unique folder ID |
| `label` | String | Folder display name |
| `parentId` | String | Parent folder ID (null = root) |
| `color` | String | Folder color |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.24 `content_items` — Content Hub Items

| Field | Type | Description |
|---|---|---|
| `id` | String | Unique item ID |
| `title` | String | Content title |
| `folderId` | String | FK → `content_folders` |
| `type` | String | `email \| blog \| article \| post \| thread \| doc \| page \| presentation` |
| `status` | String | `draft \| review \| approved \| published` |
| `channel` | String | Distribution channel |
| `preview` | String | Short preview text |
| `tags` | Array | String tags |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

### 5.25 `counters` — Sequence Counter

| Field | Type | Description |
|---|---|---|
| `_id` | String | Entity name (`lead_ref`) |
| `seq` | Number | Current counter value (atomic) |

Used to generate sequential `leadRef` values (KH-00001, KH-00002, …) via MongoDB `findOneAndUpdate + $inc`.

---

### 5.26 `aikruise_events` — Webhook Audit Log

| Field | Type | Description |
|---|---|---|
| `leadRef` | String | Lead reference ID |
| `payload` | Object | Full webhook payload received |
| `receivedAt` | DateTime | When the webhook arrived |

---

### 5.27 `voice_campaigns` — Voice Campaign Data

| Field | Type | Description |
|---|---|---|
| `leadId` | ObjectId | FK → `leads` |
| `campaignId` | String | External campaign ID |
| `status` | String | Call/campaign status |

---

## 6. Backend Modules & API Reference

Base URL: `http://localhost:8001/api`

### 6.1 `/api/leads` — Lead Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List leads. Filter: `status`, `leadRef` |
| GET | `/ref/{lead_ref}` | Get lead by human-readable ID (e.g. KH-00001) |
| GET | `/{lead_id}` | Get lead by MongoDB ObjectId |
| GET | `/{lead_id}/notes` | Get all notes for a lead |
| POST | `/` | Create single lead (auto-generates leadRef) |
| POST | `/bulk` | Bulk create leads with duplicate email detection |
| PUT | `/{lead_id}` | Full replace update |
| PATCH | `/{lead_id}` | Partial update; also supports adding notes/activities |
| DELETE | `/{lead_id}` | Delete lead + cascade delete all related collections |

**Cascade delete** removes: `lead_emails`, `lead_tags`, `lead_notes`, `lead_activities`, `lead_icp_analysis`, `lead_news_insights`, `lead_social_profiles`, `lead_deal_intelligence`, `contactproductinterests`.

---

### 6.2 `/api/accounts` — Account Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List accounts. Query: `search` |
| GET | `/data/summary` | Aggregated account-level summary |
| GET | `/by-domain/{domain}` | Get or auto-create account by domain |
| GET | `/{account_id}` | Account detail with contacts, product interests, pipeline counts |
| POST | `/` | Create account |
| PUT | `/{account_id}` | Update account |

---

### 6.3 `/api/auth` — Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/login` | Email + password → returns `{ access_token, token_type, user }` |
| POST | `/register` | Create user (`name`, `email`, `password`, `orgName`, `role`) |
| GET | `/me` | Returns current user profile (requires token) |
| POST | `/forgot-password` | Request password reset email |
| POST | `/reset-password` | Complete reset with token + new password |

---

### 6.4 `/api/workflow` — Workflow State

| Method | Endpoint | Description |
|---|---|---|
| GET | `/{lead_id}` | Get latest ICP analysis, news insights, email draft for a lead |
| PATCH | `/{lead_id}` | Save workflow results (ICP analysis, news insights, email draft) |

---

### 6.5 `/api/enrich` — AI Enrichment (Streaming SSE)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/discover` | Discover person by name → create lead → enrich → score (SSE stream) |
| POST | `/{lead_id}` | Enrich existing lead: scrape social → find signals → score ICP (SSE stream) |

**SSE Event Types emitted:**
- `discovering` — Person search started
- `discovered` — Person found, lead created
- `enriching` — Social scrape in progress (one per source)
- `icp_chunk` — Streaming ICP text chunks
- `done` — Enrichment complete

---

### 6.6 `/api/emails` — Email Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List emails. Filter: `leadId`, `type` (draft/sent) |
| GET | `/{email_id}` | Get single email |
| POST | `/` | Create email draft |
| PATCH | `/{email_id}` | Update draft |
| POST | `/{email_id}/send` | Send email via SMTP (provider: gmail/outlook/mock) |

---

### 6.7 `/api/prompts` — AI Prompt Templates

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List all active prompts |
| GET | `/{key}` | Get prompt by key |
| PUT | `/{key}` | Upsert prompt (auto-increments version) |
| DELETE | `/{key}` | Soft-delete (sets `isActive=False`) |

---

### 6.8 `/api/agents` — AI Agent Execution (Streaming SSE)

Executes the AI workflows using Azure OpenAI or Anthropic:
- **ICP Scoring** — Analyzes lead fit, returns 0–100 score, fit level, signals, recommendation
- **News Enrichment** — Finds company news, growth signals, pain points, conversation starter
- **Email Drafting** — Generates personalized cold email with subject and body

All return Server-Sent Events for real-time text streaming to the browser.

---

### 6.9 `/api/analytics` — Pipeline Analytics

| Method | Endpoint | Description |
|---|---|---|
| GET | `/rejections` | Breakdown of disqualification reasons |
| GET | `/qualrate` | Qualification rate (qualified vs disqualified) |
| GET | `/sources` | Lead performance by source |
| GET | `/reviewers` | Reviewer performance by batch run |
| GET | `/export/rejected` | Download rejected leads as CSV |

---

### 6.10 `/api/batches` — Batch Processing

| Method | Endpoint | Description |
|---|---|---|
| GET | `/config` | Get batch configuration (size, limit, reviewers) |
| PUT | `/config` | Update batch configuration |
| GET | `/queue` | Queue status: inQueue, released, scheduled counts |
| POST | `/release` | Release a batch to reviewers, record in `batchruns` |

---

### 6.11 `/api/products` — Product Catalog

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List active products |
| GET | `/{product_id}/contacts` | All leads interested in a product |
| GET | `/interests/lead/{lead_id}` | Product interests for a lead |
| POST | `/` | Create product |
| POST | `/interests` | Tag lead as interested in a product (upsert) |
| PUT | `/{product_id}` | Update product |
| DELETE | `/{product_id}` | Soft-delete product |
| DELETE | `/interests/{lead_id}/{product_id}` | Remove product interest |

---

### 6.12 `/api/graph` — D3 Visualization Data

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Hierarchical graph: root → stages → leads, with deal value links |

Nodes:
- **Level 1**: Root `Leadflow CRM`
- **Level 2**: One node per pipeline stage, with lead count and total deal value
- **Level 3**: Individual lead nodes under each stage

Links include strength (deal value) for D3 force simulation.

---

### 6.13 `/api/marketing` — Marketing Module

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard/summary` | Aggregated KPIs (leads, campaigns, content, channels) |
| GET/POST | `/campaigns` | List / create campaigns |
| GET/PUT/PATCH/DELETE | `/campaigns/{id}` | Get / update / patch / delete campaign |
| GET/POST | `/content` | List / create content pieces |
| GET/PATCH/DELETE | `/content/{id}` | Get / update / delete content |
| GET/POST | `/calendar` | List / create calendar entries |
| PATCH/DELETE | `/calendar/{id}` | Update / delete calendar entry |
| GET/POST | `/segments` | List / create audience segments |
| PATCH | `/segments/{id}` | Update segment |
| GET/POST | `/channels` | List / create social channels |
| PATCH | `/channels/{id}` | Update channel |
| GET/POST | `/timeline` | List / create timeline events |
| DELETE | `/timeline/{id}` | Delete timeline event |

---

### 6.14 `/api/content` — Content Hub

| Method | Endpoint | Description |
|---|---|---|
| GET | `/folders` | List all content folders (hierarchical) |
| POST | `/folders` | Create folder |
| PUT | `/folders/{id}` | Update folder |
| DELETE | `/folders/{id}` | Delete folder |
| GET | `/items` | List content items. Filter: `folderId`, `type`, `status` |
| POST | `/items` | Create content item |
| PUT | `/items/{id}` | Update content item |
| DELETE | `/items/{id}` | Delete content item |

---

### 6.15 `/api/aikruise` — AI Kruise Webhook Integration

| Method | Endpoint | Description |
|---|---|---|
| POST | `/leads/{lead_ref}` | Receive lead status update from AI Kruise platform |
| GET | `/events` | View webhook audit log |

**Webhook payload maps:**
- `status` → pipeline stage
- `ai_score` → ICP score
- `tier` → lead tier
- `approved` → qualification flag
- `email_sent_at` → email activity
- `instance_id` → traceability ID

**Security**: HMAC-SHA256 signature verification via `AIKRUISE_WEBHOOK_SECRET`

---

### 6.16 `/api/notifications` — Activity Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Notification feed built from `lead_activities` + recent `lead_emails` |

Returns formatted notifications with relative time (`just now`, `5m ago`, `2h ago`).

---

## 7. Frontend — Pages & Components

### Navigation

The app is a Single Page Application (SPA). Navigation is driven by an `active` state variable stored in `localStorage` and set via URL params. No URL-based routing library is used.

### Pages

| Page | Route Key | Description |
|---|---|---|
| Auth | `auth` | Login and registration forms |
| Home | `home` | Dashboard with KPI summary |
| Contacts | `contacts` | Lead list + D3 graph view + slide-in detail panel |
| Tasks | `tasks` | AI workflow execution (ICP, enrich, email) with streaming output |
| Automation | `automation` | Batch automation controls |
| Analytics | `analytics` | Charts: rejection rate, qual rate, sources, reviewers |
| Dashboard | `dashboard` | High-level KPI cards |
| Pipeline | `pipeline` | Stage-based Kanban-style lead view |
| Marketing | `marketing` | Campaigns, content, calendar, segments, channels sub-tabs |
| ContentHub | `content` | Content library folder/item browser |
| Calendar | `calendar` | Date-based event and post calendar |
| Settings | `settings` | App configuration |
| Admin | `admin` | Admin user management |
| Approvals | `approvals` | Pending lead/content approvals |
| Profile | `profile` | Logged-in user profile |

### Key Components

**DetailPanel** — The main lead interaction panel. Slides in from the right when a lead is selected. Contains:
- Lead info (name, title, company, score, status)
- Timeline of activities
- AI workflow buttons (ICP Score, Enrich, Draft Email)
- Streaming AI output display
- Notes management
- Email draft / send
- Tags and product interests

**Account360Panel** — Shows a full account view:
- All contacts at the company
- Product interests across the account
- Pipeline stage summary
- Account-level notes

**NotificationsPanel** — Real-time activity feed showing:
- Email sent events
- ICP scoring events
- Enrichment events
- Note additions
- Lead creation events

**ToastStack** — Non-blocking notifications for async operations (email sent, enrichment started, etc.)

**StepTrack** — Visual step progress tracker for multi-step AI workflows.

---

## 8. Authentication & Security

### Auth Flow

```
User submits login (email + password)
    ↓
POST /api/auth/login
    ↓
Backend: PBKDF2-SHA256 hash comparison (constant-time)
    ↓
Returns: { access_token, token_type: "bearer", user: {...} }
    ↓
Frontend stores token in localStorage
    ↓
All subsequent requests include: Authorization: Bearer <token>
```

### Password Security

| Detail | Value |
|---|---|
| Algorithm | PBKDF2-HMAC-SHA256 |
| Iterations | 260,000 |
| Salt | 16 bytes per user (hex stored) |
| Comparison | `secrets.compare_digest` (constant-time, prevents timing attacks) |

### Default Seed User

| Field | Value |
|---|---|
| Email | `admin@revyn.ai` |
| Password | `admin123` |
| Role | `super_admin` |

> **Important**: Change the default password before deploying to production.

### Roles

| Role | Permissions |
|---|---|
| `admin` | Standard CRM access |
| `super_admin` | Full access including user management |

### Webhook Security (AI Kruise)

Incoming webhooks are verified using HMAC-SHA256 signature:
- Header: `X-Signature` (format: `sha256=<hex>`)
- Secret: `AIKRUISE_WEBHOOK_SECRET` env var
- Verification: `hmac.compare_digest` (constant-time)

---

## 9. AI & Enrichment Workflows

### 9.1 ICP Scoring Workflow

```
1. Collect lead data: name, title, company, industry, enrichment context
2. Build prompt from template (key: icp_analysis) with lead variables
3. Stream to Azure OpenAI (gpt-4o-mini) or Anthropic Claude
4. Parse AI output with regex:
   - SCORE: <number>
   - FIT_LEVEL: HIGH|MEDIUM|LOW
   - COMPANY_FIT: <text>
   - PERSONA_FIT: <text>
   - KEY_SIGNALS: <text>
   - RECOMMENDATION: <text>
5. Save to: lead_icp_analysis collection
6. Update leads.score and aiOutputs.icpScore
7. Log activity: icp_scored
```

### 9.2 Social Media Enrichment Workflow

```
1. Trigger: POST /api/enrich/{lead_id}
2. For each platform (in order):
   - LinkedIn Person Profile
   - LinkedIn Company Profile
   - Twitter/X
   - Crunchbase
   - Google Search
   - Facebook
   - Instagram
   - News Headlines
3. Compose enrichment context (icpContext) from scraped data
4. Save to: lead_social_profiles collection
5. Trigger ICP scoring automatically
6. All steps streamed as SSE events to browser
```

### 9.3 News Enrichment Workflow

```
1. Use icpContext from social profiles
2. Build prompt from template (key: news_enrichment)
3. Stream to AI model
4. Parse output:
   - COMPANY_NEWS: <text>
   - GROWTH_SIGNALS: <text>
   - PAIN_POINTS: <text>
   - CONVERSATION_STARTER: <text>
5. Save to: lead_news_insights collection
6. Update aiOutputs.newsText
```

### 9.4 Email Drafting Workflow

```
1. Gather: lead name, title, company, ICP analysis, news insights
2. Build prompt from template (key: email_draft)
3. Stream to AI model
4. Parse subject line and body
5. Save to: lead_emails (type: draft, aiGenerated: true)
6. Update aiOutputs.emailDraftText and emailDraftSubject
7. Log activity: email_drafted
```

### 9.5 Person Discovery Workflow

```
1. Input: person name (and optionally company)
2. Search for person across data sources
3. Compose lead record with found data
4. Create new lead via POST /api/leads
5. Auto-trigger full enrichment (steps 9.2 → 9.1 → 9.3)
6. All steps streamed as SSE to browser
```

---

## 10. Integrations & External Services

### AI Providers

| Provider | Service | Config Key |
|---|---|---|
| Azure OpenAI | gpt-4o-mini inference | `OPENAI_API_KEY`, `OPENAI_API_URL` |
| Anthropic | Claude Sonnet 4 | `ANTHROPIC_API_KEY` |

Both providers support streaming (Server-Sent Events) and non-streaming modes.

### Email Sending

| Provider | How | Config |
|---|---|---|
| Gmail | SMTP port 587, TLS | `EMAIL_FROM`, `GMAIL_APP_PASSWORD` |
| Outlook | SMTP port 587, TLS | `EMAIL_FROM`, `OUTLOOK_APP_PASSWORD` |
| Mock | Logs to console, no send | `EMAIL_PROVIDER=mock` (default) |

Set `EMAIL_PROVIDER` env var to `gmail`, `outlook`, or `mock`.

### AI Kruise Platform

External workflow automation platform that can push lead status updates into Leadflow CRM.

- **Integration type**: Inbound webhook (AI Kruise → Leadflow)
- **Endpoint**: `POST /api/aikruise/leads/{lead_ref}`
- **Auth**: Bearer token + HMAC-SHA256 signature
- **Use case**: When AI Kruise completes automated outreach tasks, it calls back to update lead status, scores, and flags in Leadflow

Frontend also calls out to AI Kruise to trigger workflows:
- **Endpoint**: `VITE_AIKRUISE_BASE` / workflow execution
- **Auth**: JWT (`VITE_AIKRUISE_JWT`)
- **Org**: `VITE_AIKRUISE_ORG_ID`

### I AM Auth Service (SSO)

External authentication service used by the frontend for SSO login.
- Base URL: `VITE_AUTH_BASE` (e.g. `http://192.168.0.159:8002`)

### ngrok (Development Only)

Used in `start.sh` to expose the local FastAPI server on a public URL for testing webhooks from AI Kruise and other external services.

---

## 11. Environment Variables

### Backend (`python-backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `PORT` | No | Server port (default: 8001) |
| `NODE_ENV` | No | `development` or `production` |
| `OPENAI_API_KEY` | Yes (for AI) | Azure OpenAI API key |
| `OPENAI_API_URL` | Yes (for AI) | Azure OpenAI endpoint URL |
| `OPENAI_API_VERSION` | No | API version (default: 2024-12-01-preview) |
| `INFERENCE_MODEL` | No | Azure deployment name (default: gpt-4o-mini) |
| `ANTHROPIC_API_KEY` | No | Anthropic Claude API key |
| `ANTHROPIC_MODEL` | No | Claude model ID |
| `EMAIL_PROVIDER` | No | `mock \| gmail \| outlook` (default: mock) |
| `EMAIL_FROM` | If email | Sender address |
| `GMAIL_APP_PASSWORD` | If Gmail | Gmail app password (not account password) |
| `OUTLOOK_APP_PASSWORD` | If Outlook | Outlook app password |
| `AIKRUISE_WEBHOOK_SECRET` | No | HMAC secret for webhook verification |
| `AIKRUISE_API_KEY` | No | Bearer token for AI Kruise |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_AIKRUISE_BASE` | AI Kruise server base URL |
| `VITE_AUTH_BASE` | I AM auth service base URL |
| `VITE_AIKRUISE_WORKFLOW_ID` | Default workflow ID in AI Kruise |
| `VITE_AIKRUISE_CONTENTGEN_WORKFLOW_ID` | Content generation workflow ID |
| `VITE_AIKRUISE_JWT` | JWT for AI Kruise API calls |
| `VITE_AIKRUISE_ASSIGNEE` | Default assignee email for AI Kruise tasks |
| `VITE_AIKRUISE_ORG_ID` | Organization ID in AI Kruise |

---

## 12. Lead Pipeline — Stages & Flow

### The 8 Stages

```
┌─────────┐    ┌─────┐    ┌───────────────┐    ┌──────────────┐
│   CRM   │───►│ ICP │───►│ Qualification │───►│ Email Review │
└─────────┘    └─────┘    └───────────────┘    └──────────────┘
                                                       │
                                                       ▼
┌─────┐    ┌─────┐    ┌──────────┐    ┌──────────────────────┐
│ WON │◄───│DEMO │◄───│ Response │◄───│ (email sent, awaiting│
└─────┘    └─────┘    └──────────┘    └──────────────────────┘
                                                       │
                                                       ▼
                                              ┌───────────────┐
                                              │ Disqualified  │
                                              └───────────────┘
```

| Stage | `status` Value | Description |
|---|---|---|
| CRM | `crm` | Initial ingestion — raw lead data |
| ICP | `icp` | ICP scoring in progress or complete |
| Qualification | `qualification` | Under manual or automated review |
| Email Review | `email_review` | Personalized email drafted, awaiting approval |
| Response | `response` | Email sent, awaiting prospect reply |
| Demo | `demo` | Demo scheduled |
| Won | `won` | Deal closed |
| Disqualified | `disqualified` | Rejected — reason stored in `disqualifyReason` |

### Typical Lead Journey

```
1. Lead enters at CRM stage (bulk upload, manual entry, or AI discovery)
2. Enrichment runs: social scraping + ICP scoring → status → icp
3. Reviewer qualifies lead → status → qualification
4. AI drafts email → status → email_review
5. Reviewer approves, email sent → status → response
6. Prospect replies, demo booked → status → demo
7. Deal closed → status → won
   OR
   Lead rejected at any stage → status → disqualified (+ disqualifyReason)
```

### Batch Processing Flow

```
1. Leads sit in queue (status: crm, unassigned)
2. Admin triggers batch release via POST /api/batches/release
3. System distributes leads to reviewers (round-robin or by config)
4. Each lead gets assignedTo = reviewer name, batchRunId = run ID
5. Reviewers work their assigned leads
6. Analytics track qualification rates per reviewer
```

---

## 13. Startup & Deployment

### Development Setup

#### Backend

```bash
cd python-backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # Fill in your values
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

#### Frontend

```bash
cd frontend
npm install
cp .env.example .env              # Fill in your values
npm run dev                       # Starts on http://localhost:5173
```

#### All-in-One (with ngrok)

```bash
chmod +x start.sh
./start.sh
```

This script:
1. Reads `PORT` from `python-backend/.env`
2. Kills stale processes on that port
3. Activates the Python venv
4. Starts FastAPI with uvicorn
5. Waits for the health check (`GET /api/health`) to pass
6. Starts ngrok tunnel and prints the public URL

### Health Check

```
GET /api/health
→ 200 OK  { "status": "ok" }
```

### Production Considerations

| Concern | Action Required |
|---|---|
| Default admin password | Change from `admin123` before launch |
| CORS policy | Restrict `allow_origins` in `main.py` to your domain |
| `EMAIL_PROVIDER` | Set to `gmail` or `outlook`, not `mock` |
| MongoDB URI | Use a production Atlas cluster with proper IP allowlist |
| Secret keys | Rotate `AIKRUISE_WEBHOOK_SECRET` and all API keys |
| ngrok | Replace with a real reverse proxy (nginx, Caddy) |
| HTTPS | Enable TLS on all endpoints |

---

## 14. API Response Formats

### Standard List Response

```json
[
  {
    "_id": "64b1234567890abcdef12345",
    "leadRef": "KH-00001",
    "name": "John Smith",
    "email": "john@acme.com",
    "status": "icp",
    "score": 82
  }
]
```

### Enriched Lead Detail Response

```json
{
  "id": "64b1234567890abcdef12345",
  "leadRef": "KH-00001",
  "name": "John Smith",
  "email": "john@acme.com",
  "title": "VP of Engineering",
  "company": "Acme Corp",
  "score": 82,
  "status": "icp",
  "aiOutputs": {
    "icpText": "SCORE: 82\nFIT_LEVEL: HIGH\n...",
    "icpScore": 82,
    "icpFitLevel": "HIGH",
    "emailDraftSubject": "Quick question about your engineering team",
    "emailDraftText": "Hi John, ..."
  },
  "enrichment": {
    "linkedinHeadline": "VP Engineering @ Acme",
    "linkedinAbout": "...",
    "crunchbaseFunding": "Series B - $12M"
  },
  "tags": ["vip", "series-b"],
  "notes": [
    {
      "id": "...",
      "text": "Met at SaaStr 2024",
      "createdBy": "admin@revyn.ai",
      "createdAt": "2025-01-15T10:30:00Z"
    }
  ],
  "activities": [
    {
      "activityType": "icp_scored",
      "activityTitle": "ICP Scored",
      "description": "ICP score: 82 (HIGH fit)",
      "performedBy": "system",
      "timestamp": "2025-01-15T10:35:00Z"
    }
  ],
  "dealIntelligence": {
    "estimatedDealValue": 48000,
    "intent": "High",
    "buyingStage": "Evaluation"
  }
}
```

### Error Response

```json
{
  "detail": "Lead not found"
}
```

### Streaming SSE Response (Enrich / AI Agents)

```
Content-Type: text/event-stream

data: {"type": "enriching", "step": "linkedin_person", "status": "running"}

data: {"type": "enriching", "step": "linkedin_company", "status": "done"}

data: {"type": "icp_chunk", "chunk": "SCORE: 82\n"}

data: {"type": "icp_chunk", "chunk": "FIT_LEVEL: HIGH\n"}

data: {"type": "done", "results": [...]}
```

---

*Documentation generated for Leadflow CRM — Version crm-2-4*
