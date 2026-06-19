import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/leadflow?directConnection=true")

client = AsyncIOMotorClient(MONGO_URI)
# extract DB name from URI or default to 'leadflow'
db = client.get_database("leadflow")

# Collections — names match Mongoose collection names exactly
leads_col                    = db["leads"]
emails_col                   = db["lead_emails"]
accounts_col                 = db["accounts"]
batch_configs_col            = db["batchconfigs"]
batch_runs_col               = db["batchruns"]
products_col                 = db["products"]
prompts_col                  = db["prompts"]
lead_tags_col                = db["lead_tags"]
lead_notes_col               = db["lead_notes"]
lead_activities_col          = db["lead_activities"]
lead_icp_analysis_col        = db["lead_icp_analysis"]
lead_news_insights_col       = db["lead_news_insights"]
lead_social_profiles_col     = db["lead_social_profiles"]
lead_deal_intelligence_col   = db["lead_deal_intelligence"]
contact_product_interests_col = db["contactproductinterests"]
voice_campaigns_col          = db["voicecampaigns"]
