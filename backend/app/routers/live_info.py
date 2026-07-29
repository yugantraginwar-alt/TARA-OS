"""
live_info.py
============
FastAPI router that exposes real-time time, date, and weather data
via REST endpoints — consumed by the frontend dashboard.
"""

from fastapi import APIRouter, Query
from typing import Optional
from app.services import live_info_service

router = APIRouter(prefix="/live-info", tags=["Live Info"])


@router.get("/time")
def get_time():
    """Return current local time and date as structured JSON."""
    return live_info_service.get_current_datetime()


@router.get("/weather")
async def get_weather(city: Optional[str] = Query(default=None, description="City name to fetch weather for. Defaults to profile city.")):
    """
    Fetch real-time weather from Open-Meteo (no API key required).
    Returns temperature, conditions, humidity, wind speed.
    Pass ?city=Mumbai to override the default city.
    """
    weather = await live_info_service.get_weather(city_name=city)
    return weather


@router.get("/summary")
async def get_live_summary():
    """
    Combined endpoint: returns time + date + weather in a single call.
    Used by the frontend dashboard widget for efficiency.
    """
    dt = live_info_service.get_current_datetime()
    weather = await live_info_service.get_weather()
    return {
        "time": dt["time"],
        "date": dt["date"],
        "day": dt["day"],
        "iso": dt["iso"],
        "weather": weather,
        "weather_text": live_info_service.format_weather_response(weather),
    }
