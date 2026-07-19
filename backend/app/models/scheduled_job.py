from datetime import datetime
from sqlalchemy import Column, String, DateTime
from app.core.database import Base

class ScheduledJob(Base):
    __tablename__ = "scheduled_jobs"

    id = Column(String(50), primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    job_type = Column(String(50), nullable=False)            # e.g., 'reminder', 'rule_check'
    run_at = Column(DateTime, nullable=False)                # Next runtime
    recurrence = Column(String(50), nullable=True)           # 'daily', 'weekly', 'monthly', or None/one-time
    target_id = Column(String(50), nullable=True)            # associated reminder_id or task_id or rule_id
    status = Column(String(30), default="pending")           # 'pending', 'executing', 'finished', 'failed'
    created_at = Column(DateTime, default=datetime.utcnow)
