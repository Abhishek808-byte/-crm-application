from fastapi import APIRouter, HTTPException, Request
from core.database import prompts_col
from core.utils import to_oid, doc, docs

router = APIRouter()


@router.get("/")
async def list_prompts():
    items = await prompts_col.find({"isActive": True}).sort("key", 1).to_list(None)
    return docs(items)


@router.get("/{key}")
async def get_prompt(key: str):
    item = await prompts_col.find_one({"key": key, "isActive": True})
    if not item:
        raise HTTPException(404, "Prompt not found")
    return doc(item)


@router.put("/{key}")
async def upsert_prompt(key: str, request: Request):
    body = await request.json()
    existing = await prompts_col.find_one({"key": key})
    if existing:
        updated = await prompts_col.find_one_and_update(
            {"_id": existing["_id"]},
            {"$set": {**body, "version": existing.get("version", 1) + 1}},
            return_document=True,
        )
        return doc(updated)
    body["key"] = key
    body.setdefault("version", 1)
    result = await prompts_col.insert_one(body)
    item = await prompts_col.find_one({"_id": result.inserted_id})
    return doc(item)


@router.delete("/{key}")
async def delete_prompt(key: str):
    await prompts_col.find_one_and_update({"key": key}, {"$set": {"isActive": False}})
    return {"ok": True}
