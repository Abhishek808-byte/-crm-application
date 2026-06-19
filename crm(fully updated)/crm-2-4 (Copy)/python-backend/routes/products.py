from fastapi import APIRouter, HTTPException, Request
from database import products_col, contact_product_interests_col, leads_col
from utils import to_oid, doc, docs

router = APIRouter()


@router.get("/interests/lead/{lead_id}")
async def get_interests_for_lead(lead_id: str):
    oid = to_oid(lead_id)
    if not oid:
        raise HTTPException(404, "Not found")
    interests = await contact_product_interests_col.find({"leadId": oid}).to_list(None)
    # Populate product info
    for interest in interests:
        if interest.get("productId"):
            product = await products_col.find_one({"_id": interest["productId"]})
            interest["product"] = product
    return docs(interests)


@router.get("/")
async def list_products():
    items = await products_col.find({"isActive": True}).sort("name", 1).to_list(None)
    return docs(items)


@router.post("/", status_code=201)
async def create_product(request: Request):
    body = await request.json()
    from datetime import datetime, timezone
    body.setdefault("isActive", True)
    body.setdefault("createdBy", "system")
    body["createdAt"] = datetime.now(timezone.utc)
    body["updatedAt"] = datetime.now(timezone.utc)
    result = await products_col.insert_one(body)
    item = await products_col.find_one({"_id": result.inserted_id})
    return doc(item)


@router.put("/{product_id}")
async def update_product(product_id: str, request: Request):
    oid = to_oid(product_id)
    if not oid:
        raise HTTPException(404, "Not found")
    body = await request.json()
    from datetime import datetime, timezone
    body["updatedAt"] = datetime.now(timezone.utc)
    item = await products_col.find_one_and_update(
        {"_id": oid}, {"$set": body}, return_document=True
    )
    if not item:
        raise HTTPException(404, "Not found")
    return doc(item)


@router.delete("/{product_id}")
async def delete_product(product_id: str):
    oid = to_oid(product_id)
    if not oid:
        raise HTTPException(404, "Not found")
    from datetime import datetime, timezone
    await products_col.update_one({"_id": oid}, {"$set": {"isActive": False, "updatedAt": datetime.now(timezone.utc)}})
    return {"ok": True}


@router.get("/{product_id}/contacts")
async def get_product_contacts(product_id: str):
    oid = to_oid(product_id)
    if not oid:
        raise HTTPException(404, "Not found")
    interests = await contact_product_interests_col.find({"productId": oid}).to_list(None)
    lead_ids = [i["leadId"] for i in interests]
    leads = await leads_col.find(
        {"_id": {"$in": lead_ids}},
        {"name": 1, "company": 1, "title": 1, "email": 1, "status": 1, "score": 1},
    ).to_list(None)
    lead_map = {str(l["_id"]): l for l in leads}
    result = []
    for i in interests:
        entry = dict(i)
        entry["lead"] = lead_map.get(str(i.get("leadId")))
        result.append(entry)
    return docs(result)


@router.post("/interests")
async def tag_product_interest(request: Request):
    body = await request.json()
    lead_id   = to_oid(body.get("leadId"))
    product_id = to_oid(body.get("productId"))
    if not lead_id or not product_id:
        raise HTTPException(400, "leadId and productId required")
    from datetime import datetime, timezone
    interest = await contact_product_interests_col.find_one_and_update(
        {"leadId": lead_id, "productId": product_id},
        {"$set": {
            "level":     body.get("level", "medium"),
            "stage":     body.get("stage", "interested"),
            "notes":     body.get("notes", ""),
            "taggedBy":  body.get("taggedBy", "user"),
            "updatedAt": datetime.now(timezone.utc),
        }},
        upsert=True,
        return_document=True,
    )
    return doc(interest)


@router.delete("/interests/{lead_id}/{product_id}")
async def delete_product_interest(lead_id: str, product_id: str):
    await contact_product_interests_col.delete_one({
        "leadId":    to_oid(lead_id),
        "productId": to_oid(product_id),
    })
    return {"ok": True}
