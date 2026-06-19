import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from core.database import client, db, MONGO_URI
from api.leads.router     import router as leads_router
from api.accounts.router  import router as accounts_router
from api.workflow.router  import router as workflow_router
from api.enrich.router    import router as enrich_router
from api.emails.router    import router as emails_router
from api.prompts.router   import router as prompts_router
from api.agents.router    import router as agents_router
from api.analytics.router import router as analytics_router
from api.batches.router   import router as batches_router
from api.products.router  import router as products_router
from api.graph.router      import router as graph_router
from api.marketing.router  import router as marketing_router
from api.aikruise.router   import router as aikruise_router
from api.content.router        import router as content_router
from api.notifications.router  import router as notifications_router
from api.auth.router           import router as auth_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Verify MongoDB Atlas connection on startup
    try:
        await client.admin.command("ping")
        print(f"MongoDB Atlas connected: {MONGO_URI[:60]}...")
    except Exception as e:
        print(f"MongoDB connection failed: {e}")
        raise
    print(f"Leadflow Python API running on :{os.getenv('PORT', 8000)}")
    yield
    client.close()


app = FastAPI(title="Leadflow API (Python/FastAPI)", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(leads_router,     prefix="/api/leads")
app.include_router(accounts_router,  prefix="/api/accounts")
app.include_router(workflow_router,  prefix="/api/workflow")
app.include_router(enrich_router,    prefix="/api/enrich")
app.include_router(emails_router,    prefix="/api/emails")
app.include_router(prompts_router,   prefix="/api/prompts")
app.include_router(agents_router,    prefix="/api/agents")
app.include_router(analytics_router, prefix="/api/analytics")
app.include_router(batches_router,   prefix="/api/batches")
app.include_router(products_router,  prefix="/api/products")
app.include_router(graph_router,      prefix="/api/graph")
app.include_router(marketing_router,  prefix="/api/marketing")
app.include_router(aikruise_router,   prefix="/api/aikruise")
app.include_router(content_router,         prefix="/api/content")
app.include_router(notifications_router,   prefix="/api/notifications")
app.include_router(auth_router,            prefix="/api/auth")


@app.get("/api/health")
async def health():
    """Verify MongoDB connection and return server status."""
    try:
        await client.admin.command("ping")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {e}"
    return {
        "ok": db_status == "connected",
        "db": db_status,
        "database": db.name,
        "time": datetime.now(timezone.utc).isoformat(),
    }
