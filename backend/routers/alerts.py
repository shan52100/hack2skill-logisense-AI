from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Alert, Shipment
from schemas import AlertResponse, ChatRequest
import groq_ai
import uuid
from datetime import datetime
import random

router = APIRouter()


@router.get("/", response_model=List[AlertResponse])
def list_alerts(unread_only: bool = False, db: Session = Depends(get_db)):
    q = db.query(Alert)
    if unread_only:
        q = q.filter(Alert.is_read == False)
    return q.order_by(Alert.created_at.desc()).limit(100).all()


@router.get("/stats")
def alert_stats(db: Session = Depends(get_db)):
    total = db.query(Alert).count()
    unread = db.query(Alert).filter(Alert.is_read == False).count()
    by_type = {}
    by_severity = {}
    for a in db.query(Alert).all():
        by_type[a.alert_type] = by_type.get(a.alert_type, 0) + 1
        by_severity[a.severity] = by_severity.get(a.severity, 0) + 1
    return {"total": total, "unread": unread, "by_type": by_type, "by_severity": by_severity}


@router.put("/{alert_id}/read")
def mark_read(alert_id: str, db: Session = Depends(get_db)):
    a = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.is_read = True
    db.commit()
    return {"message": "Marked as read", "alert_id": alert_id}


@router.put("/mark-all-read")
def mark_all_read(db: Session = Depends(get_db)):
    db.query(Alert).filter(Alert.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All alerts marked as read"}


@router.post("/generate")
def generate_alerts(db: Session = Depends(get_db)):
    at_risk = db.query(Shipment).filter(Shipment.risk_level.in_(["HIGH", "CRITICAL"])).limit(10).all()
    created = 0
    alert_types = ["DELAY_RISK", "WEATHER", "PORT_CONGESTION", "VEHICLE_BREAKDOWN"]

    for s in at_risk:
        atype = random.choice(alert_types)
        msg_templates = {
            "DELAY_RISK": f"High delay probability ({s.delay_probability*100:.1f}%) for {s.shipment_id}",
            "WEATHER": f"Severe weather warning on route {s.origin}→{s.destination}",
            "PORT_CONGESTION": f"Port congestion alert affecting {s.shipment_id}",
            "VEHICLE_BREAKDOWN": f"Vehicle performance degraded — speed {s.vehicle_speed:.0f} km/h",
        }
        rec = groq_ai.generate_alert_recommendation(atype, {
            "shipment_id": s.shipment_id,
            "origin": s.origin,
            "destination": s.destination,
            "cargo_type": s.cargo_type,
            "risk_level": s.risk_level,
        })
        alert = Alert(
            alert_id=f"ALT-{str(uuid.uuid4())[:8].upper()}",
            shipment_id=s.shipment_id,
            alert_type=atype,
            severity=s.risk_level,
            message=msg_templates[atype],
            recommendation=rec,
            is_read=False,
        )
        db.add(alert)
        created += 1

    db.commit()
    return {"generated": created, "message": f"Created {created} new alerts"}


@router.post("/chat")
def ai_chat(req: ChatRequest, db: Session = Depends(get_db)):
    context = None
    if req.include_context:
        from models import Shipment
        total = db.query(Shipment).count()
        at_risk = db.query(Shipment).filter(Shipment.risk_level.in_(["HIGH", "CRITICAL"])).count()
        unread_alerts = db.query(Alert).filter(Alert.is_read == False).count()
        all_s = db.query(Shipment).all()
        avg_delay = sum(s.delay_probability for s in all_s) / max(len(all_s), 1)
        context = {
            "total_shipments": total,
            "at_risk": at_risk,
            "active_alerts": unread_alerts,
            "avg_delay_probability": round(avg_delay * 100, 1),
            "on_time_rate": round((1 - avg_delay) * 100, 1),
        }

    messages = [{"role": m.role, "content": m.content} for m in req.messages]
    response = groq_ai.chat_assistant(messages, context)
    return {"response": response, "model": "llama-3.3-70b-versatile"}
