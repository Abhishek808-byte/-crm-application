"""
Auth router — email/password authentication backed by MongoDB `users` collection.
Passwords are stored as PBKDF2-SHA256 hashes (no external dependencies needed).
"""
import hashlib
import os
import secrets
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr

from core.database import db

router = APIRouter()
users_col = db["users"]

# ── Helpers ───────────────────────────────────────────────────────────────────

def _hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 260_000)
    return key.hex(), salt


def _verify_password(password: str, stored_hash: str, salt: str) -> bool:
    key, _ = _hash_password(password, salt)
    return secrets.compare_digest(key, stored_hash)


def _make_token() -> str:
    return secrets.token_hex(32)


def _user_out(u: dict) -> dict:
    return {
        "id":    str(u["_id"]),
        "name":  u.get("name", ""),
        "email": u.get("email", ""),
        "role":  u.get("role", "admin"),
        "orgName": u.get("orgName", ""),
    }


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class LoginBody(BaseModel):
    email: str
    password: str
    remember: bool = False


class RegisterBody(BaseModel):
    email: str
    password: str
    fullName: str = ""
    orgName: str = ""
    role: str = "admin"
    industry: str = ""
    companySize: str = ""


class ForgotBody(BaseModel):
    email: str


# ── Startup: seed default admin if collection is empty ────────────────────────

@router.on_event("startup")
async def _seed_default_admin():
    if await users_col.count_documents({}) == 0:
        pw_hash, salt = _hash_password("admin123")
        await users_col.insert_one({
            "name":     "Admin",
            "email":    "admin@revyn.ai",
            "role":     "super_admin",
            "orgName":  "Revyn AI",
            "pwHash":   pw_hash,
            "salt":     salt,
            "token":    _make_token(),
            "createdAt": datetime.now(timezone.utc),
        })
        print("[auth] seeded default admin → admin@revyn.ai / admin123")


# ── POST /api/auth/login ──────────────────────────────────────────────────────

@router.post("/login")
async def login(body: LoginBody):
    user = await users_col.find_one({"email": body.email.lower().strip()})
    if not user:
        raise HTTPException(401, "Invalid email or password")

    if not _verify_password(body.password, user["pwHash"], user["salt"]):
        raise HTTPException(401, "Invalid email or password")

    # Rotate token on login
    token = _make_token()
    await users_col.update_one({"_id": user["_id"]}, {"$set": {"token": token}})
    user["token"] = token

    return {
        "access_token": token,
        "token_type":   "bearer",
        "user":         _user_out(user),
    }


# ── POST /api/auth/register ───────────────────────────────────────────────────

@router.post("/register")
async def register(body: RegisterBody):
    email = body.email.lower().strip()
    if await users_col.find_one({"email": email}):
        raise HTTPException(409, "An account with this email already exists")

    pw_hash, salt = _hash_password(body.password)
    token = _make_token()
    doc = {
        "name":        body.fullName or email.split("@")[0],
        "email":       email,
        "role":        body.role,
        "orgName":     body.orgName,
        "industry":    body.industry,
        "companySize": body.companySize,
        "pwHash":      pw_hash,
        "salt":        salt,
        "token":       token,
        "createdAt":   datetime.now(timezone.utc),
    }
    result = await users_col.insert_one(doc)
    doc["_id"] = result.inserted_id

    return {
        "access_token": token,
        "token_type":   "bearer",
        "user":         _user_out(doc),
    }


# ── POST /api/auth/forgot-password ───────────────────────────────────────────

@router.post("/forgot-password")
async def forgot_password(body: ForgotBody):
    # Always return success to avoid email enumeration
    user = await users_col.find_one({"email": body.email.lower().strip()})
    if user:
        reset_token = _make_token()
        await users_col.update_one(
            {"_id": user["_id"]},
            {"$set": {"resetToken": reset_token, "resetAt": datetime.now(timezone.utc)}},
        )
        # TODO: send reset email with link /?token=<reset_token>
        print(f"[auth] password reset requested for {body.email} → token={reset_token}")
    return {"message": "If that email is registered, a reset link has been sent."}


# ── POST /api/auth/reset-password ────────────────────────────────────────────

class ResetBody(BaseModel):
    token: str
    password: str


@router.post("/reset-password")
async def reset_password(body: ResetBody):
    user = await users_col.find_one({"resetToken": body.token})
    if not user:
        raise HTTPException(400, "Invalid or expired reset link")
    pw_hash, salt = _hash_password(body.password)
    await users_col.update_one(
        {"_id": user["_id"]},
        {"$set": {"pwHash": pw_hash, "salt": salt}, "$unset": {"resetToken": "", "resetAt": ""}},
    )
    return {"message": "Password updated successfully"}


# ── GET /api/auth/me ──────────────────────────────────────────────────────────

@router.get("/me")
async def me(token: str | None = None):
    if not token:
        raise HTTPException(401, "No token provided")
    user = await users_col.find_one({"token": token})
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    return _user_out(user)
