from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from models import Shipment
from schemas import ShipmentResponse, ShipmentCreate
from ml_engine import get_ml_engine
import uuid
import random
from datetime import datetime, timedelta
from route_optimizer import CITIES

router = APIRouter()


@router.get("/", response_model=List[ShipmentResponse])
def list_shipments(
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(Shipment)
    if status:
        q = q.filter(Shipment.status == status.upper())
    if risk_level:
        q = q.filter(Shipment.risk_level == risk_level.upper())
    return q.order_by(Shipment.delay_probability.desc()).limit(limit).all()


@router.get("/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(shipment_id: str, db: Session = Depends(get_db)):
    s = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return s


@router.post("/", response_model=ShipmentResponse, status_code=201)
def create_shipment(data: ShipmentCreate, db: Session = Depends(get_db)):
    if data.origin not in CITIES or data.destination not in CITIES:
        raise HTTPException(status_code=400, detail="Invalid origin or destination city")

    origin_c = CITIES[data.origin]
    dest_c = CITIES[data.destination]
    progress = 0.05
    lat = origin_c["lat"] + (dest_c["lat"] - origin_c["lat"]) * progress
    lng = origin_c["lng"] + (dest_c["lng"] - origin_c["lng"]) * progress

    ml = get_ml_engine()
    pred = ml.predict({"vehicle_speed": data.vehicle_speed or 60, "cargo_weight": data.weight})

    s = Shipment(
        shipment_id=f"SHP-{str(uuid.uuid4())[:8].upper()}",
        origin=data.origin,
        destination=data.destination,
        current_location=f"Departed {data.origin}",
        status="IN_TRANSIT",
        vehicle_speed=data.vehicle_speed or 60.0,
        route_distance=random.uniform(300, 2500),
        eta=datetime.now() + timedelta(hours=random.randint(4, 72)),
        delay_probability=pred["delay_probability"],
        risk_level=pred["risk_level"],
        lat=lat,
        lng=lng,
        cargo_type=data.cargo_type,
        weight=data.weight,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.put("/{shipment_id}/status")
def update_status(shipment_id: str, status: str, db: Session = Depends(get_db)):
    s = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Shipment not found")
    s.status = status.upper()
    db.commit()
    return {"message": "Updated", "shipment_id": shipment_id, "status": s.status}


@router.get("/{shipment_id}/risk")
def get_risk(shipment_id: str, db: Session = Depends(get_db)):
    s = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Shipment not found")
    ml = get_ml_engine()
    pred = ml.predict({
        "vehicle_speed": s.vehicle_speed or 60,
        "route_distance": s.route_distance or 500,
        "cargo_weight": s.weight or 1000,
        "time_of_day": datetime.now().hour,
    })
    s.delay_probability = pred["delay_probability"]
    s.risk_level = pred["risk_level"]
    db.commit()
    return {**pred, "shipment_id": shipment_id}
