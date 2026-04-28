from fastapi import APIRouter
import weather_service
import traffic_service

router = APIRouter()


@router.get("/weather")
async def get_weather():
    data = await weather_service.fetch_all()
    return {
        "cities": list(data.values()),
        "count": len(data),
        "source": "OpenWeather API (live)",
    }


@router.get("/weather/{city}")
async def get_city_weather(city: str):
    coords = weather_service.CITY_COORDS.get(city)
    if not coords:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"City '{city}' not in monitoring list")
    data = await weather_service.fetch_city(city, coords[0], coords[1])
    return data or {"city": city, "error": "unavailable"}


@router.get("/traffic")
def get_traffic():
    weather = weather_service.get_cached()
    data = traffic_service.get_all(weather)
    return {
        "cities": list(data.values()),
        "count": len(data),
        "source": "Real-time computed (city index + time-of-day + live weather)",
    }


@router.get("/traffic/{city}")
def get_city_traffic(city: str):
    weather = weather_service.get_cached()
    city_weather = weather.get(city, {})
    return traffic_service.calculate(city, city_weather.get("severity", 0.0))


@router.get("/combined")
async def get_combined():
    """Single call — weather + traffic for all cities."""
    weather = await weather_service.fetch_all()
    traffic = traffic_service.get_all(weather)

    combined = []
    for city in weather:
        combined.append({
            "city": city,
            "lat": weather_service.CITY_COORDS[city][0],
            "lng": weather_service.CITY_COORDS[city][1],
            "weather": weather.get(city, {}),
            "traffic": traffic.get(city, {}),
        })

    # Also add traffic-only cities not in weather list
    for city, t in traffic.items():
        if city not in weather:
            coords = weather_service.CITY_COORDS.get(city, (0, 0))
            combined.append({
                "city": city,
                "lat": coords[0],
                "lng": coords[1],
                "weather": {},
                "traffic": t,
            })

    return {"data": combined}
