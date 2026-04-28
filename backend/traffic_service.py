"""
Realistic traffic density engine.

No external API key needed — uses:
  • City-specific base congestion (sourced from INRIX / TomTom urban indices)
  • Time-of-day curve (Indian traffic peak patterns)
  • Day-of-week multiplier
  • Live weather severity → rain/fog increases congestion
  • Small Gaussian noise for realism
"""

import random
import math
from datetime import datetime
from typing import Dict

# Urban congestion index 0–1 (based on real Indian city rankings)
BASE_CONGESTION: Dict[str, float] = {
    "Mumbai":        0.78,
    "Delhi":         0.75,
    "Bangalore":     0.72,
    "Kolkata":       0.68,
    "Chennai":       0.63,
    "Hyderabad":     0.60,
    "Pune":          0.55,
    "Ahmedabad":     0.50,
    "Surat":         0.46,
    "Lucknow":       0.44,
    "Jaipur":        0.42,
    "Nagpur":        0.38,
    "Indore":        0.40,
    "Bhopal":        0.34,
    "Visakhapatnam": 0.42,
    "Kochi":         0.48,
    "Coimbatore":    0.40,
    "Patna":         0.44,
    "Vadodara":      0.42,
    "Chandigarh":    0.38,
}

# Smooth time-of-day multiplier using a double-Gaussian peak
def _time_multiplier(hour: int, weekday: int) -> float:
    if weekday >= 5:   # Weekend
        peak = 0.6 + 0.3 * math.exp(-((hour - 12) ** 2) / 18)
        return round(peak, 3)

    # Morning peak ~8–10, evening peak ~17–20
    morning = math.exp(-((hour - 8.5) ** 2) / 3.0)
    evening = math.exp(-((hour - 18.0) ** 2) / 4.0)
    off_peak_base = 0.55

    return round(off_peak_base + 0.55 * morning + 0.65 * evening, 3)


def _classify(density: float):
    if density >= 0.80: return "GRIDLOCK",  "#f43f5e"
    if density >= 0.65: return "HEAVY",     "#f97316"
    if density >= 0.45: return "MODERATE",  "#f59e0b"
    if density >= 0.25: return "LIGHT",     "#06b6d4"
    return               "FREE",            "#10b981"


def calculate(city: str, weather_severity: float = 0.0) -> dict:
    now = datetime.now()
    base   = BASE_CONGESTION.get(city, 0.45)
    t_mult = _time_multiplier(now.hour, now.weekday())
    w_bump = weather_severity * 0.22   # Rain/fog add up to +22% congestion
    noise  = random.gauss(0, 0.03)

    density = min(1.0, max(0.0, base * t_mult + w_bump + noise))
    level, color = _classify(density)

    avg_speed = max(4, 65 * (1 - density * 0.72))   # km/h city speed

    return {
        "city":          city,
        "density":       round(density, 3),
        "level":         level,
        "color":         color,
        "avg_speed_kmh": round(avg_speed, 1),
        "hour":          now.hour,
        "day":           now.strftime("%A"),
        "weekday":       now.weekday() < 5,
    }


def get_all(weather_data: dict = None) -> Dict[str, dict]:
    result = {}
    for city in BASE_CONGESTION:
        sev = 0.0
        if weather_data and city in weather_data:
            sev = weather_data[city].get("severity", 0.0)
        result[city] = calculate(city, sev)
    return result
