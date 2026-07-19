from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime
from app.core.database import Base

class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(String(50), primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    dueDate = Column(String(100), nullable=False)     # ISO DateTime String or Date
    completed = Column(Boolean, default=False)
    
    recurrence = Column(String(50), default="one-time")  # 'one-time', 'daily', 'weekly', 'monthly'
    category = Column(String(50), default="General")
    status = Column(String(30), default="pending")       # 'pending', 'completed', 'missed'
    message = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

