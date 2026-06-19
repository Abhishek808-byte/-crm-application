"""
Atomic sequential ID generator using MongoDB counters collection.

Usage:
    ref = await next_ref("leads")   # → "KH-00001", "KH-00002", …

The counters document looks like:  { _id: "leads", seq: 42 }
findOneAndUpdate with $inc is atomic — safe under concurrent inserts.
"""
from core.database import counters_col

PREFIX = "KH"
PAD    = 5          # KH-00001 … KH-99999; increase PAD if you expect >99k leads


async def next_ref(entity: str = "leads") -> str:
    """Return the next formatted reference ID for the given entity."""
    doc = await counters_col.find_one_and_update(
        {"_id": entity},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,          # return the UPDATED document
    )
    seq = doc["seq"]
    return f"{PREFIX}-{seq:0{PAD}d}"


async def backfill_leads(leads_col) -> int:
    """
    Assign leadRef to every lead that doesn't have one yet.
    Runs once at startup; subsequent calls are no-ops for already-patched leads.
    Returns the number of leads that were patched.
    """
    unpatched = await leads_col.find(
        {"leadRef": {"$exists": False}},
        {"_id": 1},
    ).sort("_id", 1).to_list(None)          # sort by ObjectId = insertion order

    patched = 0
    for lead in unpatched:
        ref = await next_ref("leads")
        await leads_col.update_one({"_id": lead["_id"]}, {"$set": {"leadRef": ref}})
        patched += 1

    return patched
