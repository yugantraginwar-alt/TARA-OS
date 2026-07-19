from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text
from app.core.database import Base

class ExecutionLog(Base):
    __tablename__ = "execution_logs"

    id = Column(String(50), primary_key=True, index=True)
    rule_id = Column(String(50), nullable=True)
    job_id = Column(String(50), nullable=True)
    event_name = Column(String(200), nullable=False)
    status = Column(String(30), nullable=False)               # 'success', 'failure'
    message = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
