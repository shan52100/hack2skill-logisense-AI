from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Shipment, RouteHistory
from schemas import RouteRequest
from route_optimizer import astar, find_alternate_routes, get_city_list
import json

router = APIRouter()


@router.get("/cities")
def list_cities():
    return {"cities": get_city_list()}


@router.post("/optimize")
def optimize_route(req: RouteRequest):
    result = astar(req.origin, req.destination, req.risk_avoidance)
    if not result:
        raise HTTPException(status_code=404, detail=f"No route found between {req.origin} and {req.destination}")
    return result


@router.get("/alternate")
def alternate_routes(origin: str, destination: str):
    routes = find_alternate_routes(origin, destination)
    if not routes:
        raise HTTPException(status_code=404, detail="No routes found")
    return {"origin": origin, "destination": destination, "routes": routes}


@router.post("/reroute/{shipment_id}")
def reroute_shipment(shipment_id: str, db: Session = Depends(get_db)):
    s = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Shipment not found")

    routes = find_alternate_routes(s.origin, s.destination)
    if not routes:
        raise HTTPException(status_code=404, detail="No alternate routes found")

    best = routes[0]
    rh = RouteHistory(
        shipment_id=shipment_id,
        origin=s.origin,
        destination=s.destination,
        path=json.dumps(best["path"]),
        distance=best["total_distance"],
        estimated_hours=best["estimated_hours"],
        route_type=best.get("route_type", "OPTIMAL"),
    )
    db.add(rh)
    s.status = "REROUTED"
    db.commit()

    return {
        "shipment_id": shipment_id,
        "new_route": best,
        "status": "REROUTED",
        "message": f"Shipment rerouted via {' → '.join(best['path'])}",
    }


@router.get("/graph")
def get_route_graph():
    from route_optimizer import CITIES, EDGES
    nodes = [{"id": name, "lat": d["lat"], "lng": d["lng"], "port": d["port"]} for name, d in CITIES.items()]
    edges = [{"source": c1, "target": c2, "distance": dist, "risk": risk} for c1, c2, dist, risk in EDGES]
    return {"nodes": nodes, "edges": edges}
