import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models.database import get_db
from backend.models.docs_state import DocsState

router = APIRouter(prefix="/api/docs", tags=["Documentation & Pitch Deck"])

ADMIN_PASSCODE = os.getenv("DOCS_ADMIN_PIN", "ERROR403")


class DocsStatePayload(BaseModel):
    published: Dict[str, Any]
    draft: Optional[Dict[str, Any]] = None
    versions: Optional[List[Dict[str, Any]]] = None


class AdminAuthPayload(BaseModel):
    passcode: str


def _verify_pin(passcode: Optional[str]) -> None:
    if not passcode or passcode.strip() != ADMIN_PASSCODE:
        raise HTTPException(status_code=403, detail="Invalid /docs admin passcode")


@router.get("/state")
async def get_docs_state(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DocsState).where(DocsState.id == 1))
    row = result.scalar_one_or_none()
    if not row:
        return {
            "exists": False,
            "published": None,
            "draft": None,
            "versions": [],
            "updated_at": None,
        }

    return {
        "exists": True,
        "published": json.loads(row.published_json) if row.published_json else None,
        "draft": json.loads(row.draft_json) if row.draft_json else None,
        "versions": json.loads(row.versions_json) if row.versions_json else [],
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


@router.post("/verify-admin")
async def verify_docs_admin(payload: AdminAuthPayload):
    _verify_pin(payload.passcode)
    return {"authenticated": True, "role": "Super Admin"}


@router.put("/state")
async def update_docs_state(
    payload: DocsStatePayload,
    x_admin_pin: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    _verify_pin(x_admin_pin)

    result = await db.execute(select(DocsState).where(DocsState.id == 1))
    row = result.scalar_one_or_none()

    published_str = json.dumps(payload.published, ensure_ascii=False)
    draft_str = json.dumps(payload.draft, ensure_ascii=False) if payload.draft is not None else None
    versions_str = json.dumps(payload.versions if payload.versions is not None else [], ensure_ascii=False)

    if not row:
        row = DocsState(
            id=1,
            published_json=published_str,
            draft_json=draft_str,
            versions_json=versions_str,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(row)
    else:
        row.published_json = published_str
        row.draft_json = draft_str
        row.versions_json = versions_str
        row.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(row)
    return {
        "status": "saved",
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }
