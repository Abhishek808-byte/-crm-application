"""
Stub scraper — returns empty enrichment data.
Replace enrich_lead() and discover_person_by_name() with real implementations
(e.g. playwright-python) when you need actual web scraping.
"""
from datetime import datetime, timezone


async def enrich_lead(name: str, company: str, title: str = "", on_progress=None) -> dict:
    if on_progress:
        for step in ["linkedin", "twitter", "crunchbase", "google"]:
            on_progress(step, {"status": "skipped", "note": "stub scraper"})
    return {
        "linkedinHeadline":    "",
        "linkedinAbout":       "",
        "twitterBio":          "",
        "linkedinCompanyBio":  "",
        "linkedinIndustry":    "",
        "linkedinEmployees":   "",
        "crunchbaseBio":       "",
        "crunchbaseFunding":   "",
        "googleSnippets":      [],
        "newsHeadlines":       [],
        "facebookDescription": "",
        "icpContext":          f"{name} at {company}. {title}",
        "enrichedAt":          datetime.now(timezone.utc).isoformat(),
        "linkedinPersonUrl":   "",
        "linkedinCompanyUrl":  "",
        "twitterUrl":          "",
    }


async def discover_person_by_name(name: str) -> dict:
    return {"company": "", "title": "", "location": ""}
