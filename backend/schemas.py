from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class ShipmentCreate(BaseModel):
    origin: str
    destination: str
    cargo_type: str
    weight: float
    vehicle_speed: Optional[float] = 60.0


class ShipmentResponse(BaseModel):
    id: int
    shipment_id: str
    origin: str
    destination: str
    current_location: Optional[str] = None
    status: str
    vehicle_speed: Optional[float] = None
    route_distance: Optional[float] = None
    eta: Optional[datetime] = None
    delay_probability: float
    risk_level: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    cargo_type: Optional[str] = None
    weight: Optional[float] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PredictionRequest(BaseModel):
    vehicle_speed: float = 60.0
    weather_severity: float = 0.2
    traffic_density: float = 0.3
    route_distance: float = 500.0
    historical_delay_rate: float = 0.1
    time_of_day: int = 12
    cargo_weight: float = 1000.0
    port_congestion: float = 0.2


class PredictionResponse(BaseModel):
    risk_level: str
    delay_probability: float
    confidence: float
    probabilities: dict
    top_risk_factors: list
    ai_recommendation: Optional[str] = None


class RouteRequest(BaseModel):
    origin: str
    destination: str
    risk_avoidance: float = 0.5


class AlertResponse(BaseModel):
    id: int
    alert_id: str
    shipment_id: Optional[str] = None
    alert_type: str
    severity: str
    message: str
    recommendation: Optional[str] = None
    is_read: bool
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    include_context: bool = True
