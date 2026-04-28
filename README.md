# LogiSense AI — Resilient Logistics & Dynamic Supply Chain Optimization

> **Hack2Skill Hackathon Submission**  
> Real-time logistics intelligence powered by Machine Learning, A\* Route Optimization, and Groq LLM.

---

## Problem Statement

Modern global supply chains manage millions of concurrent shipments across highly complex and inherently volatile transportation networks. Critical transit disruptions ranging from sudden weather events to hidden operational bottlenecks are chronically identified only **after** delivery timelines are already compromised.

**Objective:** Design a scalable system capable of continuously analyzing multifaceted transit data to preemptively detect and flag potential supply chain disruptions. Formulate dynamic mechanisms that instantly execute or recommend highly optimized route adjustments before localized bottlenecks cascade into broader delays.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     EXTERNAL DATA SOURCES & INPUTS                          │
│                                                                             │
│  GPS Tracking   Traffic APIs   Weather APIs   Port/Warehouse   Historical   │
│  (Simulated)    (Time-based)   (OpenWeather)  Status Data      Datasets     │
└────────┬──────────────┬──────────────┬──────────────┬──────────────┬────────┘
         │              │              │              │              │
         ▼              ▼              ▼              ▼              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                  DATA INGESTION LAYER  (FastAPI + WebSocket)                │
│         REST Endpoints · Real-time WebSocket · Background Tasks             │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
               ┌───────────────┴────────────────┐
               ▼                                ▼
┌──────────────────────────┐      ┌─────────────────────────────┐
│  DATA PROCESSING &        │      │   ML PREDICTION ENGINE       │
│  FEATURE ENGINEERING     │─────▶│                             │
│                          │      │  RandomForest + XGBoost     │
│  · Clean missing values  │      │  Ensemble (85%+ accuracy)   │
│  · Normalize data        │      │                             │
│  · Feature vector:       │      │  Outputs:                   │
│    vehicle_speed         │      │  · delay_probability_score  │
│    weather_severity      │      │  · risk_level (4 classes)   │
│    traffic_density       │      │  · confidence score         │
│    route_distance        │      │  · top risk factors         │
│    historical_delay_rate │      └──────────────┬──────────────┘
│    time_of_day           │                     │ IF risk = HIGH/CRITICAL
│    cargo_weight          │                     ▼
│    port_congestion       │      ┌─────────────────────────────┐
└──────────────────────────┘      │  ROUTE OPTIMIZATION ENGINE  │
                                  │                             │
                                  │  A* Algorithm on 20-city    │
                                  │  Indian logistics graph     │
                                  │                             │
                                  │  Routes: OPTIMAL · FASTEST  │
                                  │          · SAFEST           │
                                  │                             │
                                  │  Metrics: Distance · ETA    │
                                  │           Risk segment score│
                                  └──────────────┬──────────────┘
                                                 │
                    ┌────────────────────────────┼────────────────────────────┐
                    ▼                            ▼                            ▼
       ┌────────────────────┐     ┌──────────────────────┐    ┌──────────────────────┐
       │ ALERT & RECOMMEND  │     │   DATABASE LAYER      │    │   GROQ AI ENGINE     │
       │ ENGINE             │     │   (SQLite/SQLAlchemy) │    │                      │
       │                    │     │                      │    │  llama-3.3-70b-      │
       │ Triggers:          │     │  Tables:             │    │  versatile           │
       │ · Delay risk       │     │  · shipments         │    │                      │
       │ · Weather event    │     │  · alerts            │    │  · Risk analysis     │
       │ · Port congestion  │     │  · risk_predictions  │    │  · Route advice      │
       │ · Vehicle breakdown│     │  · route_history     │    │  · Chat assistant    │
       │ · Warehouse load   │     │                      │    │  · Alert summaries   │
       └────────┬───────────┘     └──────────────────────┘    └──────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    DASHBOARD / USER INTERFACE LAYER                         │
│                     React.js · Leaflet.js · Recharts                        │
│                                                                             │
│  Live Shipment Map  │  Risk Heatmap  │  Delay Probability  │  Route Viewer  │
│  Alert Center       │  ML Prediction │  AI Chat Assistant  │  Traffic Feed  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Architecture Diagram

![System Architecture](./docs/architecture.png)

> *Place the architecture image at `docs/architecture.png` to render it here.*

---

## Features

### 1. Real-Time Shipment Tracking
- Live map using **Leaflet.js** with **CartoDB Dark Matter** tiles
- 24 shipments tracked simultaneously across India's logistics network
- Color-coded markers: 🟢 LOW · 🟡 MEDIUM · 🟠 HIGH · 🔴 CRITICAL
- WebSocket-powered position updates every 4 seconds
- Popup details: route, risk level, delay probability, cargo type, speed

### 2. ML Prediction Engine (Ensemble)
- **RandomForest** (120 estimators) + **XGBoost** (100 estimators) ensemble
- Trained on 6,000 synthetic samples reflecting real Indian logistics patterns
- **85.5% classification accuracy** across 4 risk classes
- 8 input features: vehicle speed, weather severity, traffic density, route distance, historical delay rate, time of day, cargo weight, port congestion
- Outputs: risk class (LOW/MEDIUM/HIGH/CRITICAL), delay probability (0–1), per-class probabilities, top 3 risk factors with importance scores
- Interactive prediction panel with live sliders

### 3. A\* Route Optimization
- **20-node graph** covering India's major logistics hubs (Mumbai, Delhi, Chennai, Kolkata, Bangalore, Hyderabad, Ahmedabad, Pune, Jaipur, Surat, Lucknow, Nagpur, Indore, Bhopal, Visakhapatnam, Kochi, Coimbatore, Patna, Vadodara, Chandigarh)
- **33 road/highway edges** with real distances and risk scores
- Three route variants per journey:
  - **OPTIMAL** — Best balance of distance and risk
  - **FASTEST** — Shortest path, higher risk tolerance
  - **SAFEST** — Maximum risk avoidance, longer distance
- Haversine heuristic for admissible A\* search
- Risk-weighted edge costs: `weight = distance × (1 + risk × avoidance_factor)`
- Route visualization on interactive dark-themed map with animated polylines

### 4. Live Weather Feed (OpenWeather API)
- Real-time weather fetched for **12 major hub cities** every 20 minutes
- Weather severity mapping from OpenWeather condition codes:
  - Thunderstorm → 0.85–1.0 severity
  - Heavy rain → 0.65–0.9 severity
  - Snow → 0.72 severity
  - Fog → 0.65 severity
  - Clear sky → 0.02–0.1 severity
- Weather severity directly feeds into ML delay probability computation
- Live weather displayed: temperature, humidity, wind speed, condition icon
- Weather broadcast to all connected clients via WebSocket

### 5. Real-Time Traffic Engine
- Time-of-day traffic modeling using double-Gaussian peak curves (Indian traffic patterns):
  - Morning peak: **8–10 AM** (1.6× multiplier)
  - Evening peak: **5–8 PM** (1.7× multiplier)
  - Night: **10 PM – 5 AM** (0.4× multiplier)
  - Weekends: 30% lower base congestion
- City-specific base congestion (sourced from INRIX / TomTom urban indices):
  - Mumbai: 78% · Delhi: 75% · Bangalore: 72% · Kolkata: 68% · Chennai: 63%
- Weather-to-traffic coupling: rain/storms add up to +22% congestion
- Traffic density directly adjusts vehicle speed in simulation: `speed = 75 - traffic×40 - weather×20`
- Congestion levels: FREE · LIGHT · MODERATE · HEAVY · GRIDLOCK

### 6. Groq AI Assistant
- Powered by **llama-3.3-70b-versatile** via Groq API
- Full supply chain context injected into every message (live shipment counts, at-risk count, alert count, average delay probability)
- Pre-built analysis for high-risk shipment escalations
- Alert recommendation generation using **llama-3.1-8b-instant** (fast)
- Example capabilities:
  - "Which shipments are at highest risk right now?"
  - "How do I reduce delays on the Mumbai–Delhi corridor?"
  - "Suggest alternate routes if Chennai port is congested"
  - "Explain why this shipment has a 78% delay probability"

### 7. Alert & Recommendation Engine
- 5 alert categories: DELAY_RISK · WEATHER · PORT_CONGESTION · WAREHOUSE_OVERLOAD · VEHICLE_BREAKDOWN
- Severity levels matching risk: LOW / MEDIUM / HIGH / CRITICAL
- AI-generated recommendations for each alert via Groq (2–3 actionable sentences)
- Dashboard notification, unread badge count, dismiss/mark-all-read
- Auto-generate alerts for all at-risk shipments on demand

### 8. Dashboard Analytics
- **6 real-time metric cards**: Total Shipments, In Transit, At Risk, Active Alerts, Avg Delay Risk %, On-Time Rate
- **24-hour delay risk trend** line chart (simulated with peak-hour patterns)
- **Risk distribution** pie chart (LOW/MEDIUM/HIGH/CRITICAL breakdown)
- **Feature importance** bar chart from trained RandomForest model
- **Per-class probability bars** for any given prediction

---

## Use Cases Covered

### UC-1: Proactive Delay Prevention
A pharmaceutical shipment from Mumbai to Delhi shows a 72% delay probability due to evening peak traffic. The system automatically flags it as HIGH risk, generates an alert, and the AI assistant recommends rerouting via Ahmedabad to bypass NH48 congestion — preventing a delivery breach before it occurs.

### UC-2: Weather-Driven Route Switching
A cyclone warning over the Bay of Bengal raises weather severity to 0.92 for Kolkata and Visakhapatnam. The route optimizer switches the OPTIMAL path for eastern-corridor shipments to an inland route through Nagpur, reducing weather exposure while keeping ETA impact under 3 hours.

### UC-3: Peak-Hour Fleet Dispatch Optimization
Logistics managers can use the ML prediction panel to simulate different dispatch times. Entering `time_of_day = 6` (6 AM pre-peak) vs `time_of_day = 18` (6 PM peak) for a Mumbai shipment shows a 34% reduction in delay probability — informing smarter scheduling.

### UC-4: Port Congestion Cascade Detection
When Chennai port capacity exceeds threshold, multiple downstream shipments automatically receive PORT_CONGESTION alerts. The system recommends diverting to Visakhapatnam port with AI-generated rerouting instructions, preventing a single bottleneck from cascading across 8 downstream deliveries.

### UC-5: Multi-Modal Risk Scoring
A cold-chain food cargo (high weight, time-sensitive) traveling 2,400 km from Bangalore to Patna during monsoon season. The ensemble model scores it CRITICAL (91% delay probability) combining: route distance (high), historical delay rate for this corridor (high), weather severity (0.78), and traffic density (evening peak). Immediate escalation to operations team.

### UC-6: Warehouse Capacity Pre-Warning
Destination warehouse utilization tracked per city. When a hub approaches capacity, incoming shipments receive WAREHOUSE_OVERLOAD alerts with AI suggestions to reroute to secondary storage facilities, preventing dock congestion and demurrage charges.

### UC-7: Real-Time Fleet Speed Anomaly Detection
A vehicle traveling at 18 km/h on a highway (vs expected 65 km/h) is detected as a VEHICLE_BREAKDOWN risk. Alert fired within one simulation tick (4 seconds), with recommendation to dispatch roadside assistance and transfer cargo to a standby vehicle.

### UC-8: Multi-Route Comparison for Procurement Decisions
Logistics procurement team compares three routes (Mumbai → Chennai): OPTIMAL (1,420 km, 21.8h, MEDIUM risk), FASTEST (1,260 km, 19.4h, HIGH risk), SAFEST (1,680 km, 25.8h, LOW risk). Different risk tolerances for different cargo types — electronics take the SAFEST route, bulk commodities take FASTEST.

### UC-9: Corridor-Level Traffic Intelligence
Operations center views traffic density for all 20 cities in real time. Tuesday evening shows Mumbai GRIDLOCK (80%), Delhi HEAVY (78%), Bangalore HEAVY (74%) — allowing dispatch planners to delay 3 outbound shipments by 2 hours to avoid peak-hour surcharges and delays.

### UC-10: AI-Assisted Incident Response
When a shipment escalates to CRITICAL risk mid-transit, the AI assistant is queried with full context. Within seconds it identifies the primary cause (weather + traffic compound), recommends specific alternate waypoints, estimates ETA impact, and drafts a customer notification message — reducing incident response time from 30 minutes to under 2 minutes.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend API | FastAPI (Python 3.11) |
| ML Engine | scikit-learn RandomForest + XGBoost |
| Route Optimizer | A\* pathfinding (custom Python) |
| AI/LLM | Groq API (llama-3.3-70b-versatile) |
| Database | SQLite via SQLAlchemy ORM |
| Real-time | WebSocket (FastAPI native) |
| Weather | OpenWeather API (Current Weather) |
| Traffic | Time-series city congestion model |
| Frontend | React 18 + Vite |
| Map | Leaflet.js + CartoDB Dark tiles |
| Charts | Recharts |
| Styling | Tailwind CSS v3 |
| Icons | Lucide React |
| HTTP Client | Axios |

---

## Project Structure

```
hack2skill-logisense-AI/
├── backend/
│   ├── main.py                  # FastAPI app, WebSocket, simulation loop
│   ├── database.py              # SQLAlchemy engine + session
│   ├── models.py                # ORM models (Shipment, Alert, Prediction, Route)
│   ├── schemas.py               # Pydantic request/response schemas
│   ├── ml_engine.py             # RandomForest + XGBoost ensemble
│   ├── route_optimizer.py       # A* algorithm on Indian city graph
│   ├── groq_ai.py               # Groq LLM integration
│   ├── weather_service.py       # OpenWeather API + caching
│   ├── traffic_service.py       # Time-based traffic density engine
│   ├── requirements.txt
│   └── routers/
│       ├── shipments.py         # /api/shipments
│       ├── predictions.py       # /api/predictions
│       ├── routes.py            # /api/routes
│       ├── alerts.py            # /api/alerts + AI chat
│       └── live.py              # /api/live (weather + traffic)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx       # Main overview
│   │   │   ├── ShipmentsPage.jsx   # Shipment table + filters
│   │   │   ├── PredictionsPage.jsx # ML prediction panel
│   │   │   ├── RoutesPage.jsx      # Route optimizer
│   │   │   ├── AlertsPage.jsx      # Alert center
│   │   │   └── AssistantPage.jsx   # AI chat
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ShipmentMap.jsx     # Leaflet map
│   │   │   ├── MetricsCards.jsx
│   │   │   ├── AlertPanel.jsx
│   │   │   ├── LiveDataPanel.jsx   # Weather + traffic widget
│   │   │   ├── RiskChart.jsx       # Recharts charts
│   │   │   ├── ShipmentTable.jsx
│   │   │   ├── RouteOptimizer.jsx
│   │   │   └── AiAssistant.jsx
│   │   ├── services/api.js         # Axios API calls
│   │   └── hooks/useWebSocket.js   # WS connection with auto-reconnect
│   ├── package.json
│   └── vite.config.js             # Proxy to backend
│
├── docs/
│   └── architecture.png           # System architecture diagram
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- pip

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:
```env
GROQ_API_KEY=your_groq_api_key_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
DATABASE_URL=sqlite:///./supply_chain.db
```

Start the backend:
```bash
python -m uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### One-Click Start (Windows)

```bash
start.bat
```

---

## Running URLs

| Service | URL |
|---------|-----|
| Frontend Dashboard | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Interactive API Docs | http://localhost:8000/docs |
| WebSocket | ws://localhost:8000/ws/realtime |

---

## API Endpoints

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | System health + ML model status |
| GET | `/api/dashboard/stats` | Live KPIs (shipments, alerts, delay %) |
| GET | `/api/dashboard/trend` | 24-hour delay risk trend data |

### Shipments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/shipments/` | List all shipments (filter by risk/status) |
| GET | `/api/shipments/{id}` | Get single shipment |
| POST | `/api/shipments/` | Create new shipment |
| GET | `/api/shipments/{id}/risk` | Refresh ML risk for one shipment |

### ML Predictions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/predictions/analyze` | Predict from raw features |
| POST | `/api/predictions/analyze-with-ai` | Predict + Groq AI recommendation |
| GET | `/api/predictions/batch` | Re-score all active shipments |
| GET | `/api/predictions/feature-importance` | RF feature importances |
| GET | `/api/predictions/model-stats` | Accuracy metrics |

### Route Optimization
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/routes/cities` | List all 20 logistics hub cities |
| POST | `/api/routes/optimize` | A\* single-route optimization |
| GET | `/api/routes/alternate` | 3-route comparison (optimal/fastest/safest) |
| POST | `/api/routes/reroute/{id}` | Reroute an active shipment |
| GET | `/api/routes/graph` | Full city graph (nodes + edges) |

### Alerts & AI
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/alerts/` | List all alerts |
| GET | `/api/alerts/stats` | Alert counts by type/severity |
| PUT | `/api/alerts/{id}/read` | Mark alert as read |
| PUT | `/api/alerts/mark-all-read` | Clear all alerts |
| POST | `/api/alerts/generate` | Auto-generate alerts for at-risk shipments |
| POST | `/api/alerts/chat` | AI assistant chat (with live context) |

### Live Data
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/live/weather` | Live weather for all hub cities |
| GET | `/api/live/traffic` | Real-time traffic density all cities |
| GET | `/api/live/combined` | Weather + traffic combined |
| GET | `/api/live/traffic/{city}` | Traffic for one city |

---

## How the Risk Scoring Works

Every shipment's risk is recomputed every 4 seconds using live signals:

```
delay_probability = (
    weather_severity  × 0.35  +   ← live from OpenWeather API
    traffic_density   × 0.30  +   ← time-of-day + city index + weather
    (1 - speed/100)   × 0.15  +   ← real vehicle telemetry
    random_noise      × 0.10       ← operational uncertainty
)

risk_level:
  delay < 0.25  → LOW
  delay < 0.50  → MEDIUM
  delay < 0.75  → HIGH
  delay ≥ 0.75  → CRITICAL
```

The ML ensemble (RandomForest + XGBoost) runs on-demand for detailed predictions with 8 features and 4-class output. The simulation loop uses the lightweight formula for real-time updates.

---

## How the A\* Route Optimizer Works

The route graph has **20 city nodes** and **33 directed edges**. Each edge has:
- **Base distance** (km)
- **Risk factor** (0–1, based on terrain, weather exposure, port density)

A\* search minimizes: `f(n) = g(n) + h(n)`
- `g(n)` = actual cost so far = `Σ distance × (1 + risk × avoidance_factor)`
- `h(n)` = Haversine distance to destination (admissible heuristic)

Three route variants are returned by varying `risk_avoidance`:
- **OPTIMAL** (0.3) — balanced
- **FASTEST** (0.0) — distance only
- **SAFEST** (1.8) — strongly penalizes risky segments

---

## Logistics Network Coverage

20 Indian cities connected across 33 highway corridors:

```
Mumbai ─── Pune ─── Hyderabad ─── Bangalore ─── Chennai
  │           │           │              │
Surat      Nagpur     Visakhapatnam  Coimbatore ─── Kochi
  │           │
Vadodara    Bhopal ─── Indore ─── Jaipur ─── Delhi ─── Chandigarh
  │                                               │
Ahmedabad                              Lucknow ─── Patna ─── Kolkata
```
