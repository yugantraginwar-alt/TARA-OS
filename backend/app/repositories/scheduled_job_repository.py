from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.scheduled_job import ScheduledJob
from app.repositories.base_repository import BaseRepository

class ScheduledJobRepository(BaseRepository[ScheduledJob]):
    def __init__(self):
        super().__init__(ScheduledJob)

    def get_pending_runnable(self, db: Session, target_time: datetime) -> List[ScheduledJob]:
        return db.query(self.model).filter(
            self.model.status == "pending",
            self.model.run_at <= target_time
        ).all()

    def get_by_target(self, db: Session, target_id: str, job_type: str) -> Optional[ScheduledJob]:
        return db.query(self.model).filter(
            self.model.target_id == target_id,
            self.model.job_type == job_type
        ).first()

scheduled_job_repo = ScheduledJobRepository()
