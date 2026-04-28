import asyncio
import json
import logging
import random
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from typing import List

from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine, get_db
from ml_engine import get_ml_engine
from models import Alert, RiskPrediction, RouteHistory, Shipment
from route_optimizer import CITIES
from routers import alerts as alerts_router
from routers import live as live_router
from routers import predictions as predictions_router
from routers import routes as routes_router
from routers import shipments as shipments_router
import weather_service
import traffic_service

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

# ── WebSocket manager ─────────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self._connections: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self._connections.append(ws)

    def disconnect(self, ws: WebSocket):
        self._connections.discard(ws) if hasattr(self._connections, "discard") else None
        if ws in self._connections:
            self._connections.remove(ws)

    async def broadcast(self, payload: dict):
        if not self._connections:
            return
        msg = json.dumps(payload)
        dead = []
        for ws in self._connections:
            try:
                await ws.send_text(msg)
            except Exception:
                dead.append(ws)
        for ws in dead:
            if ws in self._connections:
                self._connections.remove(ws)


manager = ConnectionManager()

# ── Seed data ─────────────────────────────────────────────────────────────────

CARGO_TYPES = ["Electronics", "Pharmaceuticals", "Food & Beverage", "Automotive", "Textiles", "Chemicals", "FMCG"]
RISK_WEIGHTS = ["LOW"] * 6 + ["MEDIUM"] * 4 + ["HIGH"] * 3 + ["CRITICAL"] * 1

ALERT_TEMPLATES = {
    "DELAY_RISK":       "High delay probability detected on route",
    "WEATHER":          "Severe weather warning affecting transit corridor",
    "PORT_CONGESTION":  "Port congestion causing extended dwell times",
    "WAREHOUSE_OVERLOAD": "Destination warehouse approaching capacity limit",
    "VEHICLE_BREAKDOWN": "Vehicle telemetry indicates mechanical stress",
}


def seed_database():
    db = SessionLocal()
    try:
        if db.query(Shipment).count() > 0:
            return

        logger.info("Seeding database with sample shipments and alerts…")
        city_list = list(CITIES.keys())

        for _ in range(24):
            origin = random.choice(city_list)
            dest = random.choice([c for c in city_list if c != origin])
            risk = random.choice(RISK_WEIGHTS)
            o, d = CITIES[origin], CITIES[dest]
            prog = random.uniform(0.05, 0.95)
            lat = o["lat"] + (d["lat"] - o["lat"]) * prog
            lng = o["lng"] + (d["lng"] - o["lng"]) * prog
            dp = {"LOW": random.uniform(0.03, 0.22), "MEDIUM": random.uniform(0.28, 0.52),
                  "HIGH": random.uniform(0.58, 0.80), "CRITICAL": random.uniform(0.82, 0.98)}[risk]
            status = "AT_RISK" if risk in ("HIGH", "CRITICAL") else "IN_TRANSIT"

            db.add(Shipment(
                shipment_id=f"SHP-{str(uuid.uuid4())[:8].upper()}",
                origin=origin,
                destination=dest,
                current_location=f"En route — {int(prog * 100)}% completed",
                status=status,
                vehicle_speed=random.uniform(35, 95),
                route_distance=random.uniform(300, 2800),
                eta=datetime.now() + timedelta(hours=random.randint(2, 72)),
                delay_probability=dp,
                risk_level=risk,
                lat=lat + random.uniform(-0.3, 0.3),
                lng=lng + random.uniform(-0.3, 0.3),
                cargo_type=random.choice(CARGO_TYPES),
                weight=random.uniform(200, 6000),
            ))

        db.commit()

        # Seed alerts for at-risk shipments
        at_risk = db.query(Shipment).filter(Shipment.risk_level.in_(["HIGH", "CRITICAL"])).all()
        for s in at_risk[:6]:
            atype = random.choice(list(ALERT_TEMPLATES.keys()))
            db.add(Alert(
                alert_id=f"ALT-{str(uuid.uuid4())[:8].upper()}",
                shipment_id=s.shipment_id,
                alert_type=atype,
                severity=s.risk_level,
                message=f"{ALERT_TEMPLATES[atype]} — {s.shipment_id} ({s.origin} → {s.destination})",
                recommendation="Review route and consider proactive rerouting via alternate hubs.",
                is_read=False,
            ))

        db.commit()
        logger.info("Database seeded successfully.")
    except Exception as exc:
        logger.error(f"Seed error: {exc}")
        db.rollback()
    finally:
        db.close()


# ── Weather refresh loop (every 20 min) ──────────────────────────────────────

async def weather_refresh_loop():
    """Fetch live weather from OpenWeather API every 20 minutes."""
    while True:
        try:
            logger.info("Fetching live weather data from OpenWeather…")
            data = await weather_service.fetch_all()
            logger.info(f"Weather refreshed for {len(data)} cities")
            await manager.broadcast({
                "type": "WEATHER_UPDATE",
                "data": list(data.values()),
                "timestamp": datetime.now().isoformat(),
            })
        except Exception as exc:
            logger.error(f"Weather refresh error: {exc}")
        await asyncio.sleep(1200)   # 20 minutes


# ── Simulation loop ───────────────────────────────────────────────────────────

async def simulation_loop():
    """Broadcast real-time shipment position + risk updates every 4 seconds.
    Risk scoring is boosted by live weather severity and real-time traffic density."""
    tick = 0
    while True:
        await asyncio.sleep(4)
        tick += 1
        try:
            # Pull cached weather + compute traffic every tick (traffic is cheap)
            cached_weather = weather_service.get_cached()
            all_traffic    = traffic_service.get_all(cached_weather)

            db = SessionLocal()
            shipments = db.query(Shipment).filter(Shipment.status != "DELIVERED").limit(8).all()
            updates = []

            for s in shipments:
                if s.lat is None or s.lng is None:
                    continue

                # Move toward destination
                dest = CITIES.get(s.destination, {})
                if dest:
                    move_factor = random.uniform(0.0005, 0.002)
                    s.lat = s.lat + (dest.get("lat", s.lat) - s.lat) * move_factor + random.uniform(-0.008, 0.008)
                    s.lng = s.lng + (dest.get("lng", s.lng) - s.lng) * move_factor + random.uniform(-0.008, 0.008)

                # Live weather severity for origin city
                origin_weather  = cached_weather.get(s.origin, {})
                w_severity      = origin_weather.get("severity", 0.0)

                # Live traffic density for origin city
                origin_traffic  = all_traffic.get(s.origin, {})
                t_density       = origin_traffic.get("density", 0.4)

                # Speed: real-traffic-aware (heavy traffic slows vehicles)
                ideal_speed = 75 - t_density * 40 - w_severity * 20
                s.vehicle_speed = max(8, min(105, ideal_speed + random.gauss(0, 4)))

                # Recompute delay probability from real signals
                delay_base = (
                    w_severity * 0.35 +
                    t_density  * 0.30 +
                    (1 - s.vehicle_speed / 100) * 0.15 +
                    random.uniform(0, 0.1)
                )
                s.delay_probability = round(min(0.99, max(0.01, delay_base)), 3)

                levels = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
                thresholds = [0.25, 0.50, 0.75]
                risk_idx = sum(s.delay_probability > t for t in thresholds)
                s.risk_level = levels[risk_idx]
                s.status = "AT_RISK" if risk_idx >= 2 else "IN_TRANSIT"

                updates.append({
                    "shipment_id":       s.shipment_id,
                    "lat":               round(s.lat, 5),
                    "lng":               round(s.lng, 5),
                    "speed":             round(s.vehicle_speed, 1),
                    "risk_level":        s.risk_level,
                    "delay_probability": s.delay_probability,
                    "status":            s.status,
                    # live context extras
                    "weather_condition": origin_weather.get("condition", ""),
                    "weather_severity":  round(w_severity, 3),
                    "traffic_density":   round(t_density, 3),
                    "traffic_level":     origin_traffic.get("level", ""),
                })

            db.commit()
            db.close()

            if updates:
                # Every 15 ticks (~60s) also broadcast updated traffic snapshot
                payload: dict = {
                    "type": "SHIPMENT_UPDATE",
                    "data": updates,
                    "timestamp": datetime.now().isoformat(),
                }
                if tick % 15 == 0:
                    payload["traffic_snapshot"] = list(all_traffic.values())

                await manager.broadcast(payload)
        except Exception as exc:
            logger.error(f"Simulation error: {exc}")


# ── App lifecycle ─────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting LogiSense AI — Supply Chain Optimization System")
    Base.metadata.create_all(bind=engine)
    ml = get_ml_engine()
    ml.train()
    seed_database()
    # Initial weather fetch before simulation starts
    try:
        logger.info("Fetching initial weather data…")
        await weather_service.fetch_all()
    except Exception as exc:
        logger.warning(f"Initial weather fetch failed: {exc}")
    sim_task     = asyncio.create_task(simulation_loop())
    weather_task = asyncio.create_task(weather_refresh_loop())
    yield
    sim_task.cancel()
    weather_task.cancel()
    logger.info("System shutdown.")


app = FastAPI(
    title="LogiSense AI — Supply Chain API",
    description="Resilient Logistics & Dynamic Supply Chain Optimization",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(shipments_router.router,   prefix="/api/shipments",   tags=["Shipments"])
app.include_router(live_router.router,        prefix="/api/live",        tags=["Live Data"])
app.include_router(predictions_router.router, prefix="/api/predictions", tags=["Predictions"])
app.include_router(routes_router.router,      prefix="/api/routes",      tags=["Routes"])
app.include_router(alerts_router.router,      prefix="/api/alerts",      tags=["Alerts"])


# ── WebSocket endpoint ────────────────────────────────────────────────────────

@app.websocket("/ws/realtime")
async def ws_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


# ── REST helpers ──────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    ml = get_ml_engine()
    return {
        "status": "healthy",
        "service": "LogiSense AI",
        "models_trained": ml.is_trained,
        "timestamp": datetime.now().isoformat(),
    }


@app.get("/api/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):
    all_s = db.query(Shipment).all()
    total = len(all_s)
    in_transit = sum(1 for s in all_s if s.status == "IN_TRANSIT")
    at_risk = sum(1 for s in all_s if s.risk_level in ("HIGH", "CRITICAL"))
    delivered = sum(1 for s in all_s if s.status == "DELIVERED")
    alerts_unread = db.query(Alert).filter(Alert.is_read == False).count()
    avg_delay = sum(s.delay_probability for s in all_s) / max(total, 1)

    risk_dist = {"LOW": 0, "MEDIUM": 0, "HIGH": 0, "CRITICAL": 0}
    for s in all_s:
        if s.risk_level in risk_dist:
            risk_dist[s.risk_level] += 1

    return {
        "total_shipments": total,
        "in_transit": in_transit,
        "at_risk": at_risk,
        "delivered": delivered,
        "active_alerts": alerts_unread,
        "avg_delay_probability": round(avg_delay * 100, 1),
        "on_time_rate": round((1 - avg_delay) * 100, 1),
        "risk_distribution": risk_dist,
    }


@app.get("/api/dashboard/trend")
def risk_trend():
    """Return simulated 24-hour risk trend data."""
    now = datetime.now()
    data = []
    base_risk = 35.0
    for i in range(24):
        hour = (now.hour - 23 + i) % 24
        peak = 1.3 if hour in (8, 9, 17, 18, 19) else 1.0
        val = min(95, max(5, base_risk * peak + random.uniform(-6, 6)))
        base_risk = base_risk + random.uniform(-2, 2)
        base_risk = max(15, min(70, base_risk))
        data.append({"hour": f"{hour:02d}:00", "delay_probability": round(val, 1)})
    return {"trend": data}
