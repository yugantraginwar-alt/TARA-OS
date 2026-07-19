from datetime import datetime
from sqlalchemy import Column, String, Boolean, Float, Integer, DateTime
from app.core.database import Base

class WakeWordSettings(Base):
    __tablename__ = "wakeword_settings"

    id = Column(String(50), primary_key=True, index=True)
    wake_phrase = Column(String(100), default="Hey TARA")
    sensitivity = Column(Float, default=0.5)
    timeout = Column(Integer, default=30)
    enabled = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class WakeWordSession(Base):
    __tablename__ = "wakeword_sessions"

    id = Column(String(50), primary_key=True, index=True)
    session_id = Column(String(50), nullable=True)            # Ref to conversation session
    detected_at = Column(DateTime, default=datetime.utcnow)
    speaker_id = Column(String(100), default="owner")         # simulated speaker owner id
    status = Column(String(30), default="active")             # 'active', 'completed', 'timeout'

class ListenerStatus(Base):
    __tablename__ = "listener_status"

    id = Column(String(50), primary_key=True, index=True)
    status = Column(String(30), default="stopped")            # 'listening', 'paused', 'stopped', 'error'
    last_seen = Column(DateTime, default=datetime.utcnow)
    restart_count = Column(Integer, default=0)
