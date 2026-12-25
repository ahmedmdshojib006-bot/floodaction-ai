from datetime import datetime, timedelta, timezone
import json
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, desc, func

from backend.models.database import get_db
from backend.models.sos_report import SOSReport, SOSCreateRequest, SOSStatusUpdate
from backend.services.ai_parser import parse_sos_message, reverse_geocode_coordinates
from backend.services.connection_manager import manager

router = APIRouter(prefix="/api/sos", tags=["SOS Reports"])

@router.get("/list")
async def list_sos_reports(
    severity_score: Optional[int] = Query(None, ge=1, le=5),
    priority_level: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    query = select(SOSReport).order_by(desc(SOSReport.created_at)).limit(limit)

    if severity_score is not None:
        query = query.where(SOSReport.severity_score == severity_score)
    if priority_level:
        query = query.where(SOSReport.priority_level == priority_level.upper())
    if district and district.lower() != "all":
        query = query.where(func.lower(SOSReport.district) == district.lower())
    if status and status.lower() != "all":
        query = query.where(SOSReport.status == status.upper())

    result = await db.execute(query)
    reports = result.scalars().all()
    return [r.to_dict() for r in reports]

@router.post("/submit")
async def submit_public_sos(
    payload: SOSCreateRequest,
    db: AsyncSession = Depends(get_db)
):
    if not payload.message or not payload.message.strip():
        raise HTTPException(status_code=400, detail="SOS message cannot be empty")

    # Run AI Parser (Gemini API with fallback heuristics)
    parsed = await parse_sos_message(payload.message.strip())

    report = SOSReport(
        raw_message=payload.message.strip(),
        source=payload.source or "WEB",
        sender_info=payload.sender_info,
        location=parsed.get("location", "Bangladesh (Sector Unspecified)"),
        district=parsed.get("district", "Bangladesh"),
        people_count=parsed.get("people_count", 1),
        critical_needs=json.dumps(parsed.get("critical_needs", ["rescue_boat"])),
        severity_score=parsed.get("severity_score", 3),
        priority_level=parsed.get("priority_level", "MEDIUM"),
        lat=parsed.get("lat", 23.6850),
        lng=parsed.get("lng", 90.3563),
        status="PENDING"
    )

    db.add(report)
    await db.commit()
    await db.refresh(report)

    report_dict = report.to_dict()

    # Broadcast event via WebSocket
    await manager.broadcast({
        "event": "NEW_SOS_REPORT",
        "data": report_dict,
        "message": f"New SOS Incident at {report.location} ({report.people_count} people, {report.priority_level} priority)"
    })

    return report_dict

@router.post("/parse")
async def parse_and_create_sos(
    payload: SOSCreateRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Parses natural language emergency message (Bangla, Banglish, English),
    persists the SOS report, and triggers instant WebSocket broadcast.
    Used by Telegram Bot service and external integrations.
    """
    if not payload.message or not payload.message.strip():
        raise HTTPException(status_code=400, detail="SOS message cannot be empty")

    parsed = await parse_sos_message(payload.message.strip())
    exact_lat = payload.lat if payload.lat is not None else parsed.get("lat", 23.0159)
    exact_lng = payload.lng if payload.lng is not None else parsed.get("lng", 91.3976)
    final_loc = payload.location_override or parsed.get("location", "Feni Sector, Bangladesh")
    precision = "gps" if (payload.lat is not None and payload.lng is not None) else parsed.get("location_precision", "sector_centroid")

    report = SOSReport(
        raw_message=payload.message.strip(),
        source=payload.source or "TELEGRAM",
        sender_info=payload.sender_info,
        location=final_loc,
        district=parsed.get("district", "Feni"),
        people_count=parsed.get("people_count", 1),
        critical_needs=json.dumps(parsed.get("critical_needs", ["rescue_boat"])),
        severity_score=parsed.get("severity_score", 3),
        priority_level=parsed.get("priority_level", "MEDIUM"),
        lat=exact_lat,
        lng=exact_lng,
        status="PENDING"
    )

    db.add(report)
    await db.commit()
    await db.refresh(report)

    report_dict = report.to_dict()

    # Trigger live WebSocket broadcast to React Leaflet map
    await manager.broadcast({
        "event": "NEW_SOS_REPORT",
        "data": report_dict,
        "message": f"🚨 [TELEGRAM SOS] {report.location}: {report.people_count} people ({report.priority_level})"
    })

    return {
        "status": "success",
        "report_id": report.id,
        "location": report.location,
        "district": report.district,
        "people_count": report.people_count,
        "critical_needs": report_dict.get("critical_needs", []),
        "severity_score": report.severity_score,
        "priority_level": report.priority_level,
        "lat": report.lat,
        "lng": report.lng,
        "location_precision": precision,
        "created_at": report_dict.get("created_at")
    }

@router.patch("/{report_id}/status")
async def update_sos_status(
    report_id: int,
    payload: SOSStatusUpdate,
    db: AsyncSession = Depends(get_db)
):
    query = select(SOSReport).where(SOSReport.id == report_id)
    result = await db.execute(query)
    report = result.scalar_one_or_none()

    if not report:
        raise HTTPException(status_code=404, detail="SOS Report not found")

    report.status = payload.status
    await db.commit()
    await db.refresh(report)

    report_dict = report.to_dict()

    # Broadcast status change to connected clients
    await manager.broadcast({
        "event": "SOS_STATUS_UPDATED",
        "data": report_dict,
        "message": f"Report #{report.id} ({report.location}) status changed to {report.status}"
    })

    return report_dict

class TelegramGPSAttachRequest(BaseModel):
    chat_id: str
    sender_info: str
    lat: float
    lng: float


async def attach_or_create_gps_sos(
    db: AsyncSession,
    chat_id: str,
    sender_info: str,
    lat: float,
    lng: float
) -> dict:
    """Updates an active recent Telegram SOS from the same user with exact GPS, or creates a new GPS-pinned SOS."""
    geo = await reverse_geocode_coordinates(lat, lng)
    gps_location = geo["location"]
    gps_district = geo["district"]

    cutoff = datetime.now(timezone.utc) - timedelta(minutes=30)
    query = (
        select(SOSReport)
        .where(SOSReport.source == "TELEGRAM")
        .where(SOSReport.status == "PENDING")
        .where(SOSReport.sender_info.contains(chat_id))
        .order_by(desc(SOSReport.created_at))
        .limit(3)
    )
    res = await db.execute(query)
    candidates = res.scalars().all()

    target_report = None
    for cand in candidates:
        created = cand.created_at
        if created and created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        if not (created and created >= cutoff and "[GPS]" not in (cand.location or "")):
            continue
        is_unspecified = cand.district in ("Bangladesh", "Unknown") or "Unspecified" in (cand.location or "")
        same_district = (cand.district or "").lower() == (gps_district or "").lower()
        nearby = abs((cand.lat or 0.0) - lat) < 0.45 and abs((cand.lng or 0.0) - lng) < 0.45
        if is_unspecified or same_district or nearby:
            target_report = cand
            break

    if target_report is not None:
        target_report.location = gps_location
        target_report.district = gps_district
        target_report.lat = lat
        target_report.lng = lng
        target_report.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(target_report)
        report_dict = target_report.to_dict()
        await manager.broadcast({
            "event": "SOS_STATUS_UPDATED",
            "data": report_dict,
            "message": f"📍 Exact GPS pinned for SOS #{target_report.id}: {gps_location}"
        })
        return {"action": "updated", "report": report_dict}

    new_rep = SOSReport(
        raw_message=f"📍 Live Telegram GPS SOS shared from {gps_location}",
        source="TELEGRAM",
        sender_info=sender_info,
        location=gps_location,
        district=gps_district,
        people_count=1,
        critical_needs=json.dumps(["rescue_boat", "drinking_water"]),
        severity_score=4,
        priority_level="HIGH",
        lat=lat,
        lng=lng,
        status="PENDING"
    )
    db.add(new_rep)
    await db.commit()
    await db.refresh(new_rep)
    report_dict = new_rep.to_dict()
    await manager.broadcast({
        "event": "NEW_SOS_REPORT",
        "data": report_dict,
        "message": f"📍 [GPS SOS] {gps_location}: exact coordinates received!"
    })
    return {"action": "created", "report": report_dict}


@router.post("/telegram-gps")
async def attach_telegram_gps(
    payload: TelegramGPSAttachRequest,
    db: AsyncSession = Depends(get_db)
):
    return await attach_or_create_gps_sos(
        db=db,
        chat_id=payload.chat_id,
        sender_info=payload.sender_info,
        lat=payload.lat,
        lng=payload.lng
    )


@router.get("/stats")
async def get_sos_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SOSReport))
    reports = result.scalars().all()

    total = len(reports)
    pending = sum(1 for r in reports if r.status == "PENDING")
    dispatched = sum(1 for r in reports if r.status == "DISPATCHED")
    resolved = sum(1 for r in reports if r.status == "RESOLVED")
    critical = sum(1 for r in reports if r.severity_score == 5)
    high = sum(1 for r in reports if r.severity_score == 4)
    total_people = sum(r.people_count for r in reports if r.status != "RESOLVED")

    return {
        "total_reports": total,
        "pending": pending,
        "dispatched": dispatched,
        "resolved": resolved,
        "critical_severity": critical,
        "high_severity": high,
        "total_people_at_risk": total_people
    }
