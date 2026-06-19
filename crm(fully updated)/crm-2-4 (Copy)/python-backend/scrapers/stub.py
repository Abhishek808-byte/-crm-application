"""
Stub scraper — returns empty enrichment data.
The original Node.js backend uses Playwright (headless Chrome) to scrape
LinkedIn, Crunchbase, Twitter etc. That browser-based scraping cannot be
trivially ported to Python, so this stub keeps all API endpoints working
while returning empty enrichment results.

To add real scraping: replace enrich_lead() and discover_person_by_name()
with your own implementations (e.g. using playwright-python or requests).
"""

from datetime import datetime, timezone


async def enrich_lead(name: str, company: str, title: str = "", on_progress=None) -> dict:
    """Return empty enrichment. Extend this to add real scraping."""
    if on_progress:
        for step in ["linkedin", "twitter", "crunchbase", "google"]:
            on_progress(step, {"status": "skipped", "note": "stub scraper"})
    return {
        "linkedinHeadline": "",
        "linkedinAbout": "",
        "twitterBio": "",
        "linkedinCompanyBio": "",
        "linkedinIndustry": "",
        "linkedinEmployees": "",
        "crunchbaseBio": "",
        "crunchbaseFunding": "",
        "googleSnippets": [],
        "newsHeadlines": [],
        "facebookDescription": "",
        "icpContext": f"{name} at {company}. {title}",
        "enrichedAt": datetime.now(timezone.utc).isoformat(),
        "linkedinPersonUrl": "",
        "linkedinCompanyUrl": "",
        "twitterUrl": "",
    }


async def discover_person_by_name(name: str) -> dict:
    """Return minimal discovered data. Extend this to add real discovery."""
    return {
        "company": "",
        "title": "",
        "location": "",
    }
