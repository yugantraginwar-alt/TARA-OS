import asyncio
import uuid
from datetime import datetime, timedelta
from loguru import logger
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.websocket_manager import manager as ws_manager
from app.models.wakeword import WakeWordSettings, WakeWordSession, ListenerStatus
from app.repositories.wakeword_repository import (
    wakeword_settings_repo,
    wakeword_session_repo,
    listener_status_repo
)
from app.schemas.wakeword import WakeWordSettingsUpdate

# ------------------------------------------------------------------
# Speaker Session Architecture Interfaces
# ------------------------------------------------------------------
class SpeakerSessionManager:
    """
    Architectural interface stubs for active speaker tracking,
    session ownership, and future biometric speaker recognition.
    """
    def track_active_speaker(self, audio_chunk) -> str:
        """Simulate tracking the current audio speaker identifier."""
        return "owner"

    def verify_speaker_identity(self, speaker_id: str, audio_signature) -> bool:
        """Simulate verification of biometrics signature to enforce session ownership."""
        return True

    def get_session_owner(self) -> str:
        """Return the owner identifier of the current speaker session."""
        return "owner"

class WakeWordService:
    """
    Dedicated WakeWordService daemon.
    Manages background stubs, persistent configuration options,
    session timeouts, and starts active conversation links.
    """
    def __init__(self):
        self._running = False
        self._paused = False
        self._task = None
        self.speaker_manager = SpeakerSessionManager()

    def start(self, db: Session = None):
        own_db = False
        if db is None:
            db = SessionLocal()
            own_db = True
        try:
            settings = wakeword_settings_repo.get_active_settings(db)
            status = listener_status_repo.get_listener_status(db)
            
            if not settings.enabled:
                logger.info("Wake Word Engine is disabled in configs. Not starting daemon.")
                status.status = "stopped"
                db.commit()
                return

            if not self._running:
                self._running = True
                self._paused = False
                status.status = "listening"
                status.last_seen = datetime.utcnow()
                db.commit()
                try:
                    self._task = asyncio.create_task(self._listen_loop())
                except RuntimeError:
                    logger.warning("No active asyncio event loop found. Daemon background task bypassed (common in sync tests).")
                logger.info(f"Wake Word Engine started. Listening for wake phrase: '{settings.wake_phrase}'")
        finally:

            if own_db:
                db.close()

    def stop(self, db: Session = None):
        own_db = False
        if db is None:
            db = SessionLocal()
            own_db = True
        try:
            self._running = False
            if self._task:
                self._task.cancel()
                self._task = None
            status = listener_status_repo.get_listener_status(db)
            status.status = "stopped"
            db.commit()
            logger.info("Wake Word Engine daemon stopped.")
        finally:
            if own_db:
                db.close()

    def pause(self, db: Session = None):
        own_db = False
        if db is None:
            db = SessionLocal()
            own_db = True
        try:
            self._paused = True
            status = listener_status_repo.get_listener_status(db)
            status.status = "paused"
            db.commit()
            logger.info("Wake Word Engine paused.")
        finally:
            if own_db:
                db.close()

    def resume(self, db: Session = None):
        own_db = False
        if db is None:
            db = SessionLocal()
            own_db = True
        try:
            self._paused = False
            status = listener_status_repo.get_listener_status(db)
            status.status = "listening"
            db.commit()
            logger.info("Wake Word Engine resumed.")
        finally:
            if own_db:
                db.close()

    def get_status(self, db: Session) -> dict:
        settings = wakeword_settings_repo.get_active_settings(db)
        status = listener_status_repo.get_listener_status(db)
        
        # Check active session if any
        active_sess = wakeword_session_repo.get_active_session(db)
        
        return {
            "enabled": settings.enabled,
            "wake_phrase": settings.wake_phrase,
            "sensitivity": settings.sensitivity,
            "timeout": settings.timeout,
            "status": status.status,
            "restart_count": status.restart_count,
            "active_session": active_sess.id if active_sess else None
        }

    def update_config(self, db: Session, config_in: WakeWordSettingsUpdate) -> WakeWordSettings:
        settings = wakeword_settings_repo.get_active_settings(db)
        update_data = config_in.model_dump(exclude_unset=True)
        updated = wakeword_settings_repo.update(db, db_obj=settings, obj_in_data=update_data)
        
        # Handle daemon lifecycle changes based on toggle
        if "enabled" in update_data:
            if update_data["enabled"]:
                self.start(db)
            else:
                self.stop(db)
        elif settings.enabled and ("wake_phrase" in update_data or "sensitivity" in update_data):
            # Restart daemon to apply new phrase parameters
            self.stop(db)
            self.start(db)
            
        return updated


    async def _listen_loop(self):
        # Auto restart if crashed simulation tracker
        while self._running:
            try:
                if not self._paused:
                    db = SessionLocal()
                    try:
                        status = listener_status_repo.get_listener_status(db)
                        status.last_seen = datetime.utcnow()
                        db.commit()
                    finally:
                        db.close()
                    
                    logger.debug("[WAKE WORD LISTENER] Listening...")
                    # Simulating detection layer - do not capture micro audio
                    # This background thread is simulated without real hardware bounds
                
                await asyncio.sleep(10)
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Wake Word Listener crash: {e}")
                db = SessionLocal()
                try:
                    status = listener_status_repo.get_listener_status(db)
                    status.status = "error"
                    status.restart_count += 1
                    db.commit()
                finally:
                    db.close()
                await asyncio.sleep(5)  # Auto-recovery backoff

    async def simulate_wake_word_detection(self, db: Session) -> dict:
        """
        Manually trigger/simulate wake word detection for testing.
        Initializes an active session and broadcasts alerts via Websockets.
        """
        settings = wakeword_settings_repo.get_active_settings(db)
        
        # Prevent duplicate activations
        existing = wakeword_session_repo.get_active_session(db)
        if existing:
            # Check timeout
            delta = datetime.utcnow() - existing.detected_at
            if delta.total_seconds() > settings.timeout:
                existing.status = "timeout"
                db.commit()
            else:
                logger.info("Wake Word session already active. Ignoring trigger.")
                return {"status": "ignored", "session_id": existing.id, "message": "Duplicate activation blocked."}

        # Initialize a new wake word session
        session_id = f"ww-session-{uuid.uuid4().hex[:8]}"
        ww_session = WakeWordSession(
            id=session_id,
            session_id=str(uuid.uuid4()),
            detected_at=datetime.utcnow(),
            speaker_id="owner",
            status="active"
        )
        db.add(ww_session)
        db.commit()

        # Broadcast event to client pools
        payload = {
            "type": "wakeword_detected",
            "wake_phrase": settings.wake_phrase,
            "session_id": ww_session.session_id,
            "message": f"Wake word detected: '{settings.wake_phrase}'! Active conversation started."
        }
        await ws_manager.broadcast(payload)
        logger.info(f"Wake word '{settings.wake_phrase}' detected! Broadcast sent.")

        return {
            "status": "detected",
            "session_id": ww_session.session_id,
            "wake_phrase": settings.wake_phrase
        }

wakeword_service = WakeWordService()
