from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from core.database import leads_col
import io, csv

router = APIRouter()


@router.get("/rejections")
async def rejections():
    pipeline = [
        {"$match": {"status": "disqualified", "disqualifyReason": {"$nin": [None, ""]}}},
        {"$group": {"_id": "$disqualifyReason", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$project": {"reason": "$_id", "count": 1, "_id": 0}},
    ]
    data = await leads_col.aggregate(pipeline).to_list(None)
    total = sum(d["count"] for d in data)
    return {"total": total, "breakdown": data}


@router.get("/qualrate")
async def qualrate():
    pipeline = [
        {"$match": {"status": {"$in": ["icp", "qualification", "email_review", "response", "demo", "won", "disqualified"]}}},
        {"$group": {
            "_id": None,
            "total":        {"$sum": 1},
            "qualified":    {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
            "disqualified": {"$sum": {"$cond": [{"$eq": ["$status", "disqualified"]}, 1, 0]}},
        }},
    ]
    result = await leads_col.aggregate(pipeline).to_list(None)
    r = result[0] if result else {}
    total        = r.get("total", 0)
    qualified    = r.get("qualified", 0)
    disqualified = r.get("disqualified", 0)
    qual_rate    = round((qualified / total) * 100) if total else 0
    return {"total": total, "qualified": qualified, "disqualified": disqualified, "qualRate": qual_rate}


@router.get("/sources")
async def sources():
    pipeline = [
        {"$match": {"source": {"$nin": [None, ""]}}},
        {"$group": {
            "_id":       "$source",
            "total":     {"$sum": 1},
            "qualified": {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
            "rejected":  {"$sum": {"$cond": [{"$eq": ["$status", "disqualified"]}, 1, 0]}},
        }},
        {"$project": {
            "source": "$_id", "_id": 0, "total": 1, "qualified": 1, "rejected": 1,
            "qualRate": {"$cond": [
                {"$gt": ["$total", 0]},
                {"$round": [{"$multiply": [{"$divide": ["$qualified", "$total"]}, 100]}, 0]},
                0,
            ]},
        }},
        {"$sort": {"total": -1}},
    ]
    return await leads_col.aggregate(pipeline).to_list(None)


@router.get("/reviewers")
async def reviewers(batchRunId: str | None = None):
    from bson import ObjectId
    match: dict = {"assignedTo": {"$nin": [None, ""]}}
    if batchRunId:
        try:
            match["batchRunId"] = ObjectId(batchRunId)
        except Exception:
            match["batchRunId"] = batchRunId

    pipeline = [
        {"$match": match},
        {"$group": {
            "_id":       "$assignedTo",
            "total":     {"$sum": 1},
            "qualified": {"$sum": {"$cond": [{"$ne": ["$status", "disqualified"]}, 1, 0]}},
            "rejected":  {"$sum": {"$cond": [{"$eq": ["$status", "disqualified"]}, 1, 0]}},
        }},
        {"$project": {
            "reviewer": "$_id", "_id": 0, "total": 1, "qualified": 1, "rejected": 1,
            "qualRate": {"$cond": [
                {"$gt": ["$total", 0]},
                {"$round": [{"$multiply": [{"$divide": ["$qualified", "$total"]}, 100]}, 0]},
                0,
            ]},
        }},
        {"$sort": {"total": -1}},
    ]
    return await leads_col.aggregate(pipeline).to_list(None)


@router.get("/export/rejected")
async def export_rejected():
    leads = await leads_col.find(
        {"status": "disqualified"},
        {"name": 1, "company": 1, "email": 1, "source": 1, "industry": 1,
         "disqualifyReason": 1, "assignedTo": 1, "reviewedAt": 1, "createdAt": 1},
    ).sort("reviewedAt", -1).to_list(None)

    headers = ["name", "company", "email", "source", "industry",
               "disqualifyReason", "assignedTo", "reviewedAt", "createdAt"]

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=headers, extrasaction="ignore")
    writer.writeheader()
    for lead in leads:
        row = {h: str(lead.get(h) or "") for h in headers}
        writer.writerow(row)

    csv_bytes = output.getvalue().encode()
    return StreamingResponse(
        iter([csv_bytes]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=rejected-leads.csv"},
    )
