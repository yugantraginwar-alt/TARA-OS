from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime
from app.core.database import Base

class AutomationRule(Base):
    __tablename__ = "automation_rules"

    id = Column(String(50), primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    trigger_type = Column(String(50), nullable=False)       # e.g., 'system_start', 'reminder_time', 'task_overdue'
    trigger_condition = Column(String(200), nullable=True)  # condition parameter
    action_type = Column(String(50), nullable=False)         # e.g., 'greet_user', 'notification', 'mark_urgent', 'desktop_action'
    action_value = Column(String(500), nullable=True)        # action detail
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
