from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime
from app.core.database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    bio = Column(Text, nullable=True)
    avatar = Column(String(50), nullable=True)

    # Phase 5: Enriched Profile fields
    preferred_language = Column(String(50), default="Hinglish")
    coding_languages = Column(Text, default="")      # comma-separated
    current_projects = Column(Text, default="")      # comma-separated
    location = Column(String(200), nullable=True)
    interests = Column(Text, default="")             # comma-separated
    goals = Column(Text, default="")                 # comma-separated
    frequently_used_apps = Column(Text, default="")  # comma-separated
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

