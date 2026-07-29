"""
live_info_service.py
====================
Provides real-time factual data WITHOUT hallucination.

Sources:
  - Time / Date  → Python system clock  (always offline-safe)
  - Weather      → Open-Meteo free API  (no API key required)
  - Geocoding    → Profile location string → lat/lon via Open-Meteo geocoding

If network is unavailable the weather call catches the exception and returns
a clear "no live access" message — it NEVER invents weather data.
"""

import asyncio
import time as _time
from datetime import datetime
from typing import Optional
import httpx
from loguru import logger
from app.core.config import settings

# ---------------------------------------------------------------------------
# Time & Date
# ---------------------------------------------------------------------------

def get_current_time() -> str:
    """Return current local time as a natural string."""
    now = datetime.now()
    return now.strftime("%-I:%M %p").lstrip("0") if hasattr(now, 'strftime') else now.strftime("%I:%M %p").lstrip("0")


def get_current_date() -> str:
    """Return current local date as a natural string."""
    now = datetime.now()
    return now.strftime("%A, %d %B %Y")


def get_current_datetime() -> dict:
    """Return both time and date."""
    now = datetime.now()
    # Handle Windows which doesn't support %-I
    try:
        time_str = now.strftime("%-I:%M %p")
    except ValueError:
        time_str = now.strftime("%I:%M %p").lstrip("0")
    return {
        "time": time_str,
        "date": now.strftime("%A, %d %B %Y"),
        "iso": now.isoformat(),
        "day": now.strftime("%A"),
        "month": now.strftime("%B"),
        "year": str(now.year),
    }


# ---------------------------------------------------------------------------
# Weather (Open-Meteo — free, no API key)
# ---------------------------------------------------------------------------

# WMO Weather interpretation codes → human readable
_WMO_CODES = {
    0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast",
    45: "foggy", 48: "icy fog",
    51: "light drizzle", 53: "moderate drizzle", 55: "heavy drizzle",
    61: "light rain", 63: "moderate rain", 65: "heavy rain",
    71: "light snow", 73: "moderate snow", 75: "heavy snow",
    80: "light showers", 81: "moderate showers", 82: "heavy showers",
    95: "thunderstorm", 96: "thunderstorm with hail", 99: "severe thunderstorm",
}


async def _geocode_city(city: str) -> Optional[tuple]:
    """Convert a city name to (lat, lon) using Open-Meteo's geocoding API."""
    url = "https://geocoding-api.open-meteo.com/v1/search"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(url, params={"name": city, "count": 1, "language": "en", "format": "json"})
            if r.status_code == 200:
                data = r.json()
                results = data.get("results", [])
                if results:
                    return results[0]["latitude"], results[0]["longitude"], results[0].get("name", city)
    except Exception as e:
        logger.warning(f"[WEATHER] Geocoding failed for '{city}': {e}")
    return None


async def get_weather(city_name: Optional[str] = None) -> dict:
    """
    Fetch current weather from Open-Meteo.

    Priority for location:
      1. city_name argument (if provided by router from user's query)
      2. settings.WEATHER_CITY_NAME (from .env or profile)
      3. Default: Delhi, India

    Returns a dict with keys: city, temperature_c, feels_like_c, condition,
    humidity, wind_kph, description — or error key if unavailable.
    """
    # Determine coordinates
    lat = settings.WEATHER_LAT
    lon = settings.WEATHER_LON
    display_city = settings.WEATHER_CITY

    if city_name:
        geo = await _geocode_city(city_name)
        if geo:
            lat, lon, display_city = geo
        else:
            display_city = city_name  # Use user's name even if geocoding failed
    elif not lat or not lon:
        # Default fallback: Delhi
        lat, lon, display_city = 28.6139, 77.2090, "Delhi"

    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": [
            "temperature_2m",
            "apparent_temperature",
            "relative_humidity_2m",
            "wind_speed_10m",
            "weathercode",
        ],
        "wind_speed_unit": "kmh",
        "timezone": "auto",
    }

    try:
        t0 = _time.time()
        async with httpx.AsyncClient(timeout=8.0) as client:
            r = await client.get(url, params=params)

        if r.status_code != 200:
            logger.warning(f"[WEATHER] Open-Meteo returned {r.status_code}")
            return {"error": "Weather data temporarily unavailable."}

        data = r.json()
        current = data.get("current", {})
        temp = current.get("temperature_2m")
        feels = current.get("apparent_temperature")
        humidity = current.get("relative_humidity_2m")
        wind = current.get("wind_speed_10m")
        wcode = current.get("weathercode", 0)
        condition = _WMO_CODES.get(wcode, "unknown conditions")

        logger.info(f"[WEATHER] Fetched in {_time.time()-t0:.2f}s: {display_city} {temp}°C {condition}")
        return {
            "city": display_city,
            "temperature_c": temp,
            "feels_like_c": feels,
            "humidity_pct": humidity,
            "wind_kph": wind,
            "condition": condition,
            "wmo_code": wcode,
        }

    except httpx.TimeoutException:
        logger.warning("[WEATHER] Open-Meteo request timed out.")
        return {"error": "I don't have live access to weather right now. Please check a weather app."}
    except Exception as e:
        logger.warning(f"[WEATHER] Unexpected error: {e}")
        return {"error": "I don't have live access to weather right now. Please check a weather app."}


def format_weather_response(weather: dict, lang: str = "en") -> str:
    """Convert weather dict to a natural spoken sentence."""
    if "error" in weather:
        return weather["error"]

    city = weather.get("city", "your location")
    temp = weather.get("temperature_c")
    feels = weather.get("feels_like_c")
    condition = weather.get("condition", "")
    humidity = weather.get("humidity_pct")
    wind = weather.get("wind_kph")

    if lang == "hi":
        return (
            f"{city} mein abhi {condition} hai. "
            f"Temperature {temp}°C hai, feel hota hai {feels}°C. "
            f"Humidity {humidity}% aur wind speed {wind} km/h."
        )
    else:
        return (
            f"{city}: {condition}, {temp}°C (feels like {feels}°C). "
            f"Humidity {humidity}%, wind {wind} km/h."
        )
