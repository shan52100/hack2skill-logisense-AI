from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text
from sqlalchemy.sql import func
from database import Base


class Shipment(Base):
    __tablename__ = "shipments"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(String, unique=True, index=True)
    origin = Column(String)
    destination = Column(String)
    current_location = Column(String)
    status = Column(String, default="IN_TRANSIT")
    vehicle_speed = Column(Float)
    route_distance = Column(Float)
    eta = Column(DateTime)
    delay_probability = Column(Float, default=0.0)
    risk_level = Column(String, default="LOW")
    lat = Column(Float)
    lng = Column(Float)
    cargo_type = Column(String)
    weight = Column(Float)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(String, unique=True, index=True)
    shipment_id = Column(String)
    alert_type = Column(String)
    severity = Column(String)
    message = Column(Text)
    recommendation = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())


class RiskPrediction(Base):
    __tablename__ = "risk_predictions"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(String, index=True)
    delay_probability = Column(Float)
    risk_level = Column(String)
    weather_severity = Column(Float)
    traffic_density = Column(Float)
    vehicle_speed = Column(Float)
    confidence_score = Column(Float)
    ai_recommendation = Column(Text)
    created_at = Column(DateTime, server_default=func.now())


class RouteHistory(Base):
    __tablename__ = "route_history"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(String, index=True)
    origin = Column(String)
    destination = Column(String)
    path = Column(Text)
    distance = Column(Float)
    estimated_hours = Column(Float)
    route_type = Column(String)
    created_at = Column(DateTime, server_default=func.now())
