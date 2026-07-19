from datetime import datetime
from sqlalchemy import Column, String, Text, Boolean, DateTime
from app.core.database import Base

class Task(Base):
    __tablename__ = "tasks"

    id = Column(String(50), primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String(20), default="medium")  # 'low', 'medium', 'high'
    tags = Column(String(200), default="")           # Comma-separated tags
    dueDate = Column(String(50), nullable=False)     # Format: YYYY-MM-DD
    status = Column(String(30), default="todo")      # 'todo', 'in_progress', 'completed'
    
    category = Column(String(50), default="General")
    recurring = Column(Boolean, default=False)
    recurrence_pattern = Column(String(100), nullable=True) # "daily", "weekly", "monthly"
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

