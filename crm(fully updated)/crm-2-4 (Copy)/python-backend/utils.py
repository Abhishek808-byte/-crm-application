import json
from bson import ObjectId
from datetime import datetime, date


def to_oid(id_str: str) -> ObjectId | None:
    try:
        return ObjectId(str(id_str))
    except Exception:
        return None


def serialize(obj):
    """Recursively convert MongoDB doc to JSON-serializable dict."""
    if obj is None:
        return None
    if isinstance(obj, ObjectId):
        return str(obj)
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, dict):
        return {k: serialize(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [serialize(item) for item in obj]
    return obj


def doc(d: dict | None) -> dict | None:
    """Serialize a single MongoDB document."""
    return serialize(d) if d else None


def docs(lst: list) -> list:
    """Serialize a list of MongoDB documents."""
    return [serialize(d) for d in lst]
