from typing import List
from sqlalchemy.orm import Session
from app.models.task import Task
from app.repositories.base_repository import BaseRepository

class TaskRepository(BaseRepository[Task]):
    def __init__(self):
        super().__init__(Task)

    def get_by_status(self, db: Session, status: str) -> List[Task]:
        return db.query(self.model).filter(self.model.status == status).all()

task_repo = TaskRepository()
