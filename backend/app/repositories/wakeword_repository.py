from sqlalchemy.orm import Session
from app.models.wakeword import WakeWordSettings, WakeWordSession, ListenerStatus
from app.repositories.base_repository import BaseRepository

class WakeWordSettingsRepository(BaseRepository[WakeWordSettings]):
    def __init__(self):
        super().__init__(WakeWordSettings)

    def get_active_settings(self, db: Session) -> WakeWordSettings:
        # TARA only has a single settings record (id='default')
        settings = db.query(self.model).filter(self.model.id == "default").first()
        if not settings:
            # Seed the default record if missing
            settings = WakeWordSettings(
                id="default",
                wake_phrase="Hey TARA",
                sensitivity=0.5,
                timeout=30,
                enabled=False
            )
            db.add(settings)
            db.commit()
            db.refresh(settings)
        return settings

class WakeWordSessionRepository(BaseRepository[WakeWordSession]):
    def __init__(self):
        super().__init__(WakeWordSession)

    def get_active_session(self, db: Session) -> WakeWordSession:
        return db.query(self.model).filter(self.model.status == "active").first()

class ListenerStatusRepository(BaseRepository[ListenerStatus]):
    def __init__(self):
        super().__init__(ListenerStatus)

    def get_listener_status(self, db: Session) -> ListenerStatus:
        status = db.query(self.model).filter(self.model.id == "default").first()
        if not status:
            status = ListenerStatus(
                id="default",
                status="stopped",
                restart_count=0
            )
            db.add(status)
            db.commit()
            db.refresh(status)
        return status

wakeword_settings_repo = WakeWordSettingsRepository()
wakeword_session_repo = WakeWordSessionRepository()
listener_status_repo = ListenerStatusRepository()
