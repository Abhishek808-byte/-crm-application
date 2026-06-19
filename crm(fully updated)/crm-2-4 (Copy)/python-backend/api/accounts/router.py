from fastapi import APIRouter, HTTPException, Request
from core.database import accounts_col, leads_col, contact_product_interests_col, products_col
from core.utils import to_oid, doc, docs

router = APIRouter()


@router.get("/data/summary")
async def account_summary():
    pipeline = [
        {"$group": {
            "_id":            "$company",
            "domain":         {"$first": "$domain"},
            "count":          {"$sum": 1},
            "avgScore":       {"$avg": "$score"},
            "statuses":       {"$push": "$status"},
            "decisionMakers": {"$sum": {"$cond": [{"$eq": ["$decisionMakerType", "decision_maker"]}, 1, 0]}},
        }},
        {"$sort": {"count": -1}},
    ]
    return await leads_col.aggregate(pipeline).to_list(None)


@router.get("/by-domain/{domain}")
async def get_by_domain(domain: str):
    account = await accounts_col.find_one({"domain": domain})
    if not account:
        leads = await leads_col.find({"domain": domain}).limit(1).to_list(1)
        sample = leads[0] if leads else {}
        from datetime import datetime, timezone
        result = await accounts_col.insert_one({
            "name":      sample.get("company") or domain,
            "domain":    domain,
            "industry":  sample.get("industry", ""),
            "createdAt": datetime.now(timezone.utc),
            "updatedAt": datetime.now(timezone.utc),
        })
        account = await accounts_col.find_one({"_id": result.inserted_id})
    return doc(account)


@router.get("/")
async def list_accounts(q: str | None = None):
    fltr = {}
    if q:
        fltr["name"] = {"$regex": q, "$options": "i"}
    items = await accounts_col.find(fltr).sort("name", 1).limit(100).to_list(None)
    return docs(items)


@router.post("/", status_code=201)
async def create_account(request: Request):
    body = await request.json()
    from datetime import datetime, timezone
    body["createdAt"] = datetime.now(timezone.utc)
    body["updatedAt"] = datetime.now(timezone.utc)
    result = await accounts_col.insert_one(body)
    item = await accounts_col.find_one({"_id": result.inserted_id})
    return doc(item)


@router.get("/{account_id}")
async def get_account(account_id: str):
    oid = to_oid(account_id)
    if not oid:
        raise HTTPException(404, "Not found")
    account = await accounts_col.find_one({"_id": oid})
    if not account:
        raise HTTPException(404, "Not found")

    contacts = await leads_col.find(
        {"accountId": account_id},
        {"name": 1, "title": 1, "email": 1, "status": 1, "score": 1,
         "decisionMakerType": 1, "relationshipTags": 1, "domain": 1, "avatar": 1, "source": 1},
    ).to_list(None)

    lead_ids = [c["_id"] for c in contacts]
    interests = await contact_product_interests_col.find({"leadId": {"$in": lead_ids}}).to_list(None)
    product_ids = list({str(i.get("productId")) for i in interests if i.get("productId")})
    from bson import ObjectId
    products = await products_col.find({"_id": {"$in": [ObjectId(p) for p in product_ids if p]}}).to_list(None)

    pipeline_counts: dict = {}
    for c in contacts:
        s = c.get("status", "")
        pipeline_counts[s] = pipeline_counts.get(s, 0) + 1

    return {
        "account":          doc(account),
        "contacts":         docs(contacts),
        "productInterests": docs(interests),
        "products":         docs(products),
        "pipeline":         pipeline_counts,
    }


@router.put("/{account_id}")
async def update_account(account_id: str, request: Request):
    oid = to_oid(account_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()
    from datetime import datetime, timezone
    body["updatedAt"] = datetime.now(timezone.utc)
    item = await accounts_col.find_one_and_update(
        {"_id": oid}, {"$set": body}, return_document=True
    )
    if not item:
        raise HTTPException(404, "Not found")
    return doc(item)
