from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.wakeword import WakeWordSettingsSchema, WakeWordSettingsUpdate
from app.services.wake_word_service import wakeword_service

router = APIRouter(prefix="/wakeword", tags=["Wake Word Engine"])

@router.get("/status")
def get_wakeword_status(db: Session = Depends(get_db)):
    """Fetch status and current parameters for the Wake Word listener."""
    return wakeword_service.get_status(db)

@router.post("/start")
def start_wakeword_listener(db: Session = Depends(get_db)):
    """Turn on the wake word listener daemon."""
    wakeword_service.start(db)
    return {"status": "started", "detail": "Wake Word Engine started."}

@router.post("/stop")
def stop_wakeword_listener(db: Session = Depends(get_db)):
    """Turn off the wake word listener daemon."""
    wakeword_service.stop(db)
    return {"status": "stopped", "detail": "Wake Word Engine stopped."}


@router.patch("/config", response_model=WakeWordSettingsSchema)
def update_wakeword_config(request: WakeWordSettingsUpdate, db: Session = Depends(get_db)):
    """Update settings parameters like sensitivity, timeout, and wake phrase."""
    return wakeword_service.update_config(db, request)

@router.post("/trigger")
async def trigger_wakeword_simulation(db: Session = Depends(get_db)):
    """Simulate a wake word detection event (triggers active conversation links)."""
    return await wakeword_service.simulate_wake_word_detection(db)
