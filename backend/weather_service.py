import httpx
import asyncio
import logging
from datetime import datetime
from typing import Dict, Optional
import os
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

API_KEY = os.getenv("OPENWEATHER_API_KEY", "")
BASE_URL = "https://api.openweathermap.org/data/2.5/weather"
CACHE_TTL_SECONDS = 1200  # 20 minutes — stays well within free-tier 1000/day limit

CITY_COORDS: Dict[str, tuple] = {
    "Mumbai":        (19.0760, 72.8777),
    "Delhi":         (28.6139, 77.2090),
    "Chennai":       (13.0827, 80.2707),
    "Kolkata":       (22.5726, 88.3639),
    "Bangalore":     (12.9716, 77.5946),
    "Hyderabad":     (17.3850, 78.4867),
    "Ahmedabad":     (23.0225, 72.5714),
    "Pune":          (18.5204, 73.8567),
    "Jaipur":        (26.9124, 75.7873),
    "Surat":         (21.1702, 72.8311),
    "Lucknow":       (26.8467, 80.9462),
    "Nagpur":        (21.1458, 79.0882),
}

_cache: Dict[str, dict] = {}   # city → {"data": {...}, "ts": float}


def _severity(weather_id: int, wind_mps: float) -> float:
    """Map OpenWeather condition code + wind to a 0-1 logistics-risk severity."""
    w = wind_speed_factor = min(0.25, wind_mps / 40)
    if 200 <= weather_id < 300:   return min(1.0, 0.85 + w)    # Thunderstorm
    if 300 <= weather_id < 400:   return 0.20                   # Drizzle
    if weather_id in (502, 503, 504, 511, 522):
        return min(0.92, 0.70 + w)                              # Heavy rain
    if 500 <= weather_id < 600:   return 0.35 + w               # Light/mod rain
    if 600 <= weather_id < 700:   return 0.72                   # Snow
    if weather_id in (741, 762, 771, 781):
        return 0.65                                              # Fog/ash/tornado
    if 700 <= weather_id < 800:   return 0.30                   # Haze/mist/dust
    if weather_id == 800:         return max(0.02, w)            # Clear sky
    return 0.06                                                  # Clouds


async def fetch_city(city: str, lat: float, lng: float) -> Optional[dict]:
    """Return weather dict for one city (uses cache)."""
    now = datetime.now().timestamp()
    cached = _cache.get(city)
    if cached and (now - cached["ts"]) < CACHE_TTL_SECONDS:
        return cached["data"]

    if not API_KEY:
        logger.warning("OPENWEATHER_API_KEY not set — skipping live fetch")
        return None

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(BASE_URL, params={
                "lat": lat, "lon": lng,
                "appid": API_KEY, "units": "metric",
            })
        if resp.status_code != 200:
            logger.warning(f"OpenWeather {resp.status_code} for {city}")
            return cached["data"] if cached else None

        raw = resp.json()
        wid  = raw["weather"][0]["id"]
        wind = raw["wind"]["speed"]

        data = {
            "city":        city,
            "condition":   raw["weather"][0]["main"],
            "description": raw["weather"][0]["description"].title(),
            "temp_c":      round(raw["main"]["temp"], 1),
            "feels_like":  round(raw["main"]["feels_like"], 1),
            "humidity":    raw["main"]["humidity"],
            "wind_speed":  round(wind, 1),
            "visibility":  raw.get("visibility", 10000) / 1000,   # km
            "weather_id":  wid,
            "icon":        raw["weather"][0]["icon"],
            "icon_url":    f"https://openweathermap.org/img/wn/{raw['weather'][0]['icon']}@2x.png",
            "severity":    round(_severity(wid, wind), 3),
            "fetched_at":  datetime.now().isoformat(),
        }
        _cache[city] = {"data": data, "ts": now}
        logger.info(f"Weather updated: {city} — {data['condition']} sev={data['severity']}")
        return data

    except Exception as exc:
        logger.error(f"Weather fetch error ({city}): {exc}")
        return cached["data"] if cached else None


async def fetch_all() -> Dict[str, dict]:
    """Fetch / refresh weather for all hub cities concurrently."""
    tasks = [fetch_city(c, lat, lng) for c, (lat, lng) in CITY_COORDS.items()]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return {
        city: res
        for city, res in zip(CITY_COORDS.keys(), results)
        if isinstance(res, dict)
    }


def get_cached() -> Dict[str, dict]:
    """Return whatever is in cache right now (no network call)."""
    return {c: v["data"] for c, v in _cache.items()}


def get_severity(city: str) -> float:
    """Quick severity lookup for a city (0 if not cached)."""
    cached = _cache.get(city)
    return cached["data"]["severity"] if cached else 0.0
