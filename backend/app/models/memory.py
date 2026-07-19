from datetime import datetime
from sqlalchemy import Column, String, Text, Boolean, Float, DateTime
from app.core.database import Base


class Memory(Base):
    __tablename__ = "memories"

    id = Column(String(50), primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    text = Column(Text, nullable=False)
    category = Column(String(50), default="Preference")   # Project|Preference|Note|Goal|Fact
    pinned = Column(Boolean, default=False)
    date = Column(String(100), nullable=False)             # Human-readable offset string

    # Phase 5: Memory Engine fields
    importance_score = Column(Float, default=0.5)          # 0.0–1.0
    source = Column(String(100), default="user_input")     # user_input|auto_extracted|voice
    tags = Column(Text, default="")                        # comma-separated tag list
    embedding_json = Column(Text, nullable=True)           # JSON array placeholder for embeddings
    expires_at = Column(DateTime, nullable=True)           # NULL = never expires
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

