from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Shipment, RiskPrediction
from schemas import PredictionRequest, PredictionResponse
from ml_engine import get_ml_engine
import groq_ai
from datetime import datetime

router = APIRouter()


@router.post("/analyze", response_model=PredictionResponse)
def analyze_features(req: PredictionRequest, db: Session = Depends(get_db)):
    ml = get_ml_engine()
    result = ml.predict(req.model_dump())

    db_pred = RiskPrediction(
        shipment_id="MANUAL",
        delay_probability=result["delay_probability"],
        risk_level=result["risk_level"],
        weather_severity=req.weather_severity,
        traffic_density=req.traffic_density,
        vehicle_speed=req.vehicle_speed,
        confidence_score=result["confidence"],
    )
    db.add(db_pred)
    db.commit()

    return PredictionResponse(**result)


@router.post("/analyze-with-ai", response_model=PredictionResponse)
def analyze_with_ai(req: PredictionRequest, db: Session = Depends(get_db)):
    ml = get_ml_engine()
    result = ml.predict(req.model_dump())

    dummy_shipment = {
        "shipment_id": "MANUAL-ANALYSIS",
        "origin": "Origin Hub",
        "destination": "Destination Hub",
        "risk_level": result["risk_level"],
        "delay_probability": result["delay_probability"],
        "vehicle_speed": req.vehicle_speed,
        "cargo_type": "General",
        "weight": req.cargo_weight,
        "status": "IN_TRANSIT",
    }
    ai_rec = groq_ai.analyze_shipment_risk(dummy_shipment)
    result["ai_recommendation"] = ai_rec
    return PredictionResponse(**result)


@router.get("/batch")
def batch_predict(db: Session = Depends(get_db)):
    ml = get_ml_engine()
    shipments = db.query(Shipment).filter(Shipment.status != "DELIVERED").all()
    results = []
    for s in shipments:
        pred = ml.predict({
            "vehicle_speed": s.vehicle_speed or 60,
            "route_distance": s.route_distance or 500,
            "cargo_weight": s.weight or 1000,
            "time_of_day": datetime.now().hour,
        })
        s.delay_probability = pred["delay_probability"]
        s.risk_level = pred["risk_level"]
        results.append({"shipment_id": s.shipment_id, **pred})
    db.commit()
    return {"updated": len(results), "predictions": results}


@router.get("/model-stats")
def model_stats():
    ml = get_ml_engine()
    return ml.get_model_stats()


@router.get("/feature-importance")
def feature_importance():
    ml = get_ml_engine()
    data = ml.get_feature_importance()
    return {"features": [{"name": k, "importance": v} for k, v in sorted(data.items(), key=lambda x: x[1], reverse=True)]}
