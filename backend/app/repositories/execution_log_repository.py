from typing import List
from sqlalchemy.orm import Session
from app.models.execution_log import ExecutionLog
from app.repositories.base_repository import BaseRepository

class ExecutionLogRepository(BaseRepository[ExecutionLog]):
    def __init__(self):
        super().__init__(ExecutionLog)

    def get_latest(self, db: Session, limit: int = 100) -> List[ExecutionLog]:
        return db.query(self.model).order_by(self.model.timestamp.desc()).limit(limit).all()

execution_log_repo = ExecutionLogRepository()
