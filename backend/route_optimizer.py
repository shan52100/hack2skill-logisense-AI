import heapq
import math
from typing import Dict, List, Optional, Tuple

CITIES: Dict[str, dict] = {
    "Mumbai":        {"lat": 19.0760, "lng": 72.8777, "port": True,  "cap": 0.7},
    "Delhi":         {"lat": 28.6139, "lng": 77.2090, "port": False, "cap": 0.5},
    "Chennai":       {"lat": 13.0827, "lng": 80.2707, "port": True,  "cap": 0.6},
    "Kolkata":       {"lat": 22.5726, "lng": 88.3639, "port": True,  "cap": 0.8},
    "Bangalore":     {"lat": 12.9716, "lng": 77.5946, "port": False, "cap": 0.4},
    "Hyderabad":     {"lat": 17.3850, "lng": 78.4867, "port": False, "cap": 0.5},
    "Ahmedabad":     {"lat": 23.0225, "lng": 72.5714, "port": False, "cap": 0.6},
    "Pune":          {"lat": 18.5204, "lng": 73.8567, "port": False, "cap": 0.5},
    "Jaipur":        {"lat": 26.9124, "lng": 75.7873, "port": False, "cap": 0.4},
    "Surat":         {"lat": 21.1702, "lng": 72.8311, "port": True,  "cap": 0.6},
    "Lucknow":       {"lat": 26.8467, "lng": 80.9462, "port": False, "cap": 0.5},
    "Nagpur":        {"lat": 21.1458, "lng": 79.0882, "port": False, "cap": 0.4},
    "Indore":        {"lat": 22.7196, "lng": 75.8577, "port": False, "cap": 0.4},
    "Bhopal":        {"lat": 23.2599, "lng": 77.4126, "port": False, "cap": 0.3},
    "Visakhapatnam": {"lat": 17.6868, "lng": 83.2185, "port": True,  "cap": 0.5},
    "Kochi":         {"lat":  9.9312, "lng": 76.2673, "port": True,  "cap": 0.6},
    "Coimbatore":    {"lat": 11.0168, "lng": 76.9558, "port": False, "cap": 0.4},
    "Patna":         {"lat": 25.5941, "lng": 85.1376, "port": False, "cap": 0.3},
    "Vadodara":      {"lat": 22.3072, "lng": 73.1812, "port": False, "cap": 0.4},
    "Chandigarh":    {"lat": 30.7333, "lng": 76.7794, "port": False, "cap": 0.3},
}

# (city1, city2, distance_km, risk_0_to_1)
EDGES: List[Tuple[str, str, float, float]] = [
    ("Mumbai",    "Pune",          150,  0.10),
    ("Mumbai",    "Ahmedabad",     530,  0.20),
    ("Mumbai",    "Surat",         280,  0.15),
    ("Mumbai",    "Nagpur",        820,  0.25),
    ("Mumbai",    "Hyderabad",     710,  0.20),
    ("Pune",      "Hyderabad",     560,  0.20),
    ("Pune",      "Nagpur",        680,  0.20),
    ("Ahmedabad", "Jaipur",        670,  0.25),
    ("Ahmedabad", "Delhi",         940,  0.30),
    ("Ahmedabad", "Surat",         265,  0.10),
    ("Ahmedabad", "Indore",        400,  0.15),
    ("Ahmedabad", "Vadodara",      110,  0.08),
    ("Delhi",     "Jaipur",        280,  0.20),
    ("Delhi",     "Lucknow",       550,  0.25),
    ("Delhi",     "Patna",        1000,  0.30),
    ("Delhi",     "Chandigarh",    250,  0.15),
    ("Jaipur",    "Lucknow",       570,  0.25),
    ("Jaipur",    "Indore",        490,  0.20),
    ("Lucknow",   "Patna",         500,  0.20),
    ("Lucknow",   "Nagpur",        800,  0.30),
    ("Nagpur",    "Hyderabad",     500,  0.20),
    ("Nagpur",    "Indore",        470,  0.20),
    ("Nagpur",    "Bhopal",        350,  0.15),
    ("Indore",    "Bhopal",        195,  0.10),
    ("Bhopal",    "Nagpur",        355,  0.15),
    ("Hyderabad", "Bangalore",     570,  0.15),
    ("Hyderabad", "Chennai",       630,  0.20),
    ("Hyderabad", "Visakhapatnam", 630,  0.20),
    ("Bangalore", "Chennai",       350,  0.10),
    ("Bangalore", "Coimbatore",    360,  0.10),
    ("Bangalore", "Kochi",         540,  0.15),
    ("Chennai",   "Coimbatore",    490,  0.10),
    ("Chennai",   "Visakhapatnam", 800,  0.25),
    ("Coimbatore","Kochi",         205,  0.10),
    ("Kolkata",   "Patna",         580,  0.25),
    ("Kolkata",   "Visakhapatnam",1200,  0.35),
    ("Kolkata",   "Bhopal",       1350,  0.40),
    ("Surat",     "Vadodara",      150,  0.10),
    ("Vadodara",  "Indore",        300,  0.15),
]


def _haversine(c1: str, c2: str) -> float:
    a, b = CITIES[c1], CITIES[c2]
    lat1, lng1 = math.radians(a["lat"]), math.radians(a["lng"])
    lat2, lng2 = math.radians(b["lat"]), math.radians(b["lng"])
    dlat, dlng = lat2 - lat1, lng2 - lng1
    x = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * math.asin(math.sqrt(x)) * 6371


def _build_graph(risk_avoidance: float) -> Dict[str, list]:
    g = {c: [] for c in CITIES}
    for c1, c2, dist, risk in EDGES:
        if c1 in CITIES and c2 in CITIES:
            w = dist * (1 + risk * risk_avoidance)
            g[c1].append((c2, w, dist, risk))
            g[c2].append((c1, w, dist, risk))
    return g


def astar(origin: str, destination: str, risk_avoidance: float = 0.5) -> Optional[dict]:
    if origin not in CITIES or destination not in CITIES:
        return None
    if origin == destination:
        return {"path": [origin], "waypoints": [{"city": origin, **CITIES[origin]}],
                "total_distance": 0, "estimated_hours": 0, "risk_level": "LOW"}

    graph = _build_graph(risk_avoidance)
    # (f, city, path, actual_dist, max_risk)
    heap = [(0.0, origin, [origin], 0.0, 0.0)]
    g_scores: Dict[str, float] = {origin: 0.0}

    while heap:
        f, current, path, actual_dist, max_risk = heapq.heappop(heap)
        if current == destination:
            waypoints = [{"city": c, "lat": CITIES[c]["lat"], "lng": CITIES[c]["lng"]} for c in path]
            hours = actual_dist / 65.0
            return {
                "path": path,
                "waypoints": waypoints,
                "total_distance": round(actual_dist, 1),
                "estimated_hours": round(hours, 1),
                "max_risk_segment": round(max_risk, 3),
                "risk_level": "CRITICAL" if max_risk > 0.6 else ("HIGH" if max_risk > 0.4 else ("MEDIUM" if max_risk > 0.2 else "LOW")),
            }

        curr_g = g_scores.get(current, float("inf"))
        if f > curr_g + _haversine(current, destination) + 1e-6:
            continue

        for neighbor, weight, dist, risk in graph[current]:
            new_g = curr_g + weight
            if new_g < g_scores.get(neighbor, float("inf")):
                g_scores[neighbor] = new_g
                h = _haversine(neighbor, destination)
                heapq.heappush(heap, (new_g + h, neighbor, path + [neighbor], actual_dist + dist, max(max_risk, risk)))

    return None


def find_alternate_routes(origin: str, destination: str) -> List[dict]:
    configs = [
        (0.3, "OPTIMAL",  "Best balance of speed and safety"),
        (0.0, "FASTEST",  "Shortest path — higher risk tolerance"),
        (1.8, "SAFEST",   "Maximum risk avoidance — longer distance"),
    ]
    seen_paths = set()
    results = []
    for avoid, rtype, desc in configs:
        r = astar(origin, destination, avoid)
        if r:
            key = tuple(r["path"])
            if key not in seen_paths:
                seen_paths.add(key)
                r["route_type"] = rtype
                r["description"] = desc
                results.append(r)
    return results


def get_city_list() -> List[dict]:
    return [{"name": n, **v} for n, v in CITIES.items()]
