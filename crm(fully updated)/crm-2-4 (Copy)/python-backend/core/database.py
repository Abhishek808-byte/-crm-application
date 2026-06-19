"""
Centralized MongoDB connection — single client shared across the entire app.
All collection references live here; import from this module everywhere.
"""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv(
    "MONGO_URI",
    "mongodb+srv://data-iot-pipeline:f8DbblL1RKfmRioR@data-iot-uat-cluster.xlyjd7z.mongodb.net/leadflow?retryWrites=true&w=majority&appName=Data-Iot-Uat-Cluster",
)

# Single client — Motor manages a connection pool internally
client = AsyncIOMotorClient(MONGO_URI)
db = client.get_database("leadflow")

# Atomic sequence counters  { _id: "leads", seq: N }
counters_col = db["counters"]

# ── Collections ──────────────────────────────────────────────────────────────
# Names match Mongoose collection names exactly — do NOT rename
leads_col                     = db["leads"]
emails_col                    = db["lead_emails"]
accounts_col                  = db["accounts"]
batch_configs_col             = db["batchconfigs"]
batch_runs_col                = db["batchruns"]
products_col                  = db["products"]
prompts_col                   = db["prompts"]
lead_tags_col                 = db["lead_tags"]
lead_notes_col                = db["lead_notes"]
lead_activities_col           = db["lead_activities"]
lead_icp_analysis_col         = db["lead_icp_analysis"]
lead_news_insights_col        = db["lead_news_insights"]
lead_social_profiles_col      = db["lead_social_profiles"]
lead_deal_intelligence_col    = db["lead_deal_intelligence"]
contact_product_interests_col = db["contactproductinterests"]
voice_campaigns_col           = db["voicecampaigns"]

# ── Marketing collections ─────────────────────────────────────────────────────
marketing_campaigns_col       = db["marketing_campaigns"]
marketing_content_col         = db["marketing_content"]
marketing_calendar_col        = db["marketing_calendar"]
marketing_timeline_col        = db["marketing_timeline"]
marketing_segments_col        = db["marketing_segments"]
marketing_channels_col        = db["marketing_channels"]

# ── Content Hub collections ───────────────────────────────────────────────────
content_folders_col           = db["content_folders"]
content_items_col             = db["content_items"]
