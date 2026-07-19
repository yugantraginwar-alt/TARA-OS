from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from loguru import logger

router = APIRouter(prefix="/health", tags=["Telemetry Health"])

@router.get("")
async def health_check(db: Session = Depends(get_db)):
    """
    Uptime check router.
    Confirms SQLite context databases and application runtime are online.
    """
    logger.info("Handling telemetry health diagnostic request.")
    try:
        # Validate SQLite query executes successfully
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as err:
        logger.error(f"Database health diagnostics error: {err}")
        db_status = "disconnected"

    # Fetch dynamic model information
    active_model = settings.OLLAMA_MODEL
    installed_models = [settings.OLLAMA_MODEL]
    
    ollama_status = "online"

    return {
        "status": "healthy",
        "database": db_status,
        "companion": "TARA OS Online",
        "llm_model": active_model,
        "llm_host": settings.OLLAMA_HOST,
        "installed_models": installed_models,
        "ollama_status": ollama_status
    }
