import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from bson import ObjectId
from core.database import leads_col, batch_configs_col, batch_runs_col
from core.utils import to_oid, doc, docs

router = APIRouter()


@router.get("/config")
async def get_config():
    config = await batch_configs_col.find_one({"name": "default"})
    if not config:
        result = await batch_configs_col.insert_one({
            "name": "default", "batchSize": 100, "dailyLimit": 100,
            "alertThreshold": 40, "reviewers": [], "active": True,
            "createdAt": datetime.now(timezone.utc), "updatedAt": datetime.now(timezone.utc),
        })
        config = await batch_configs_col.find_one({"_id": result.inserted_id})
    return doc(config)


@router.put("/config")
async def update_config(request: Request):
    body = await request.json()
    allowed = {k: body[k] for k in ["batchSize", "dailyLimit", "alertThreshold", "reviewers"] if k in body}
    allowed["updatedAt"] = datetime.now(timezone.utc)
    config = await batch_configs_col.find_one_and_update(
        {"name": "default"},
        {"$set": allowed},
        upsert=True,
        return_document=True,
    )
    return doc(config)


@router.get("/queue")
async def get_queue():
    config, in_queue, released = await asyncio.gather(
        batch_configs_col.find_one({"name": "default"}),
        leads_col.count_documents({"status": "crm", "batchRunId": None}),
        leads_col.count_documents({"status": "crm", "batchRunId": {"$ne": None}}),
    )
    daily = (config or {}).get("dailyLimit", 100)
    return {
        "inQueue":        in_queue,
        "released":       released,
        "releasingToday": min(in_queue, daily),
        "scheduled":      max(0, in_queue - daily),
        "dailyLimit":     daily,
        "batchSize":      (config or {}).get("batchSize", 100),
    }


@router.post("/release")
async def release_batch(request: Request):
    body = await request.json()
    config = await batch_configs_col.find_one({"name": "default"})
    limit     = body.get("limit") or (config or {}).get("dailyLimit", 100)
    reviewers = body.get("reviewers") or (config or {}).get("reviewers", [])

    leads = await leads_col.find({"status": "crm", "batchRunId": None}).sort("createdAt", 1).limit(limit).to_list(None)
    if not leads:
        return {"ok": True, "released": 0, "message": "No leads in queue"}

    total_in_queue = await leads_col.count_documents({"status": "crm", "batchRunId": None})
    assignments = []

    if reviewers:
        chunks: dict[str, list] = {r["name"]: [] for r in reviewers}
        for i, lead in enumerate(leads):
            reviewer = reviewers[i % len(reviewers)]
            chunks[reviewer["name"]].append(lead["_id"])
        assignments = [{"reviewer": r["name"], "quota": len(chunks[r["name"]]), "qualified": 0, "rejected": 0} for r in reviewers]
        for reviewer_name, ids in chunks.items():
            if ids:
                await leads_col.update_many({"_id": {"$in": ids}}, {"$set": {"assignedTo": reviewer_name}})

    now = datetime.now(timezone.utc)
    run_result = await batch_runs_col.insert_one({
        "configId":       config["_id"] if config else None,
        "status":         "running",
        "totalInQueue":   total_in_queue,
        "releasedCount":  len(leads),
        "scheduledCount": max(0, total_in_queue - len(leads)),
        "assignments":    assignments,
        "startedAt":      now,
        "completedAt":    None,
        "createdAt":      now,
        "updatedAt":      now,
    })
    run_id = run_result.inserted_id

    await leads_col.update_many(
        {"_id": {"$in": [l["_id"] for l in leads]}},
        {"$set": {"batchRunId": run_id}},
    )

    return {"ok": True, "released": len(leads), "scheduledCount": max(0, total_in_queue - len(leads)), "runId": str(run_id)}


@router.get("/runs")
async def list_runs():
    items = await batch_runs_col.find().sort("createdAt", -1).limit(20).to_list(None)
    return docs(items)


@router.get("/runs/{run_id}")
async def get_run(run_id: str):
    oid = to_oid(run_id)
    if not oid:
        raise HTTPException(404, "Not found")
    run = await batch_runs_col.find_one({"_id": oid})
    if not run:
        raise HTTPException(404, "Not found")
    return doc(run)


@router.post("/runs/{run_id}/complete")
async def complete_run(run_id: str):
    oid = to_oid(run_id)
    if not oid:
        raise HTTPException(404, "Not found")
    run = await batch_runs_col.find_one({"_id": oid})
    if not run:
        raise HTTPException(404, "Not found")

    qual, rej_breakdown, source_breakdown, reviewer_stats = await asyncio.gather(
        leads_col.aggregate([
            {"$match": {"batchRunId": oid}},
            {"$group": {
                "_id": None,
                "total":     {"$sum": 1},
                "qualified": {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
                "rejected":  {"$sum": {"$cond": [{"$eq": ["$status", "disqualified"]}, 1, 0]}},
            }},
        ]).to_list(None),
        leads_col.aggregate([
            {"$match": {"batchRunId": oid, "status": "disqualified", "disqualifyReason": {"$nin": [None, ""]}}},
            {"$group": {"_id": "$disqualifyReason", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$project": {"reason": "$_id", "count": 1, "_id": 0}},
        ]).to_list(None),
        leads_col.aggregate([
            {"$match": {"batchRunId": oid, "source": {"$nin": [None, ""]}}},
            {"$group": {
                "_id":       "$source",
                "total":     {"$sum": 1},
                "qualified": {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
            }},
            {"$project": {
                "source": "$_id", "_id": 0, "total": 1, "qualified": 1,
                "qualRate": {"$cond": [{"$gt": ["$total", 0]},
                    {"$round": [{"$multiply": [{"$divide": ["$qualified", "$total"]}, 100]}, 0]}, 0]},
            }},
        ]).to_list(None),
        leads_col.aggregate([
            {"$match": {"batchRunId": oid, "assignedTo": {"$nin": [None, ""]}}},
            {"$group": {
                "_id":       "$assignedTo",
                "assigned":  {"$sum": 1},
                "qualified": {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
                "rejected":  {"$sum": {"$cond": [{"$eq": ["$status", "disqualified"]}, 1, 0]}},
            }},
        ]).to_list(None),
    )

    q = qual[0] if qual else {"total": 0, "qualified": 0, "rejected": 0}
    qual_rate = round((q["qualified"] / q["total"]) * 100) / 100 if q["total"] else 0
    now = datetime.now(timezone.utc)

    updated = await batch_runs_col.find_one_and_update(
        {"_id": oid},
        {"$set": {
            "status":      "completed",
            "completedAt": now,
            "updatedAt":   now,
            "assignments": [{"reviewer": r["_id"], "quota": r["assigned"], "qualified": r["qualified"], "rejected": r["rejected"]} for r in reviewer_stats],
            "report": {
                "totalReviewed":      q["total"],
                "qualRate":           qual_rate,
                "rejectionBreakdown": rej_breakdown,
                "sourceBreakdown":    source_breakdown,
                "generatedAt":        now,
            },
        }},
        return_document=True,
    )
    return doc(updated)
