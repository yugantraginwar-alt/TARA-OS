from typing import List
from sqlalchemy.orm import Session
from app.models.reminder import Reminder
from app.repositories.base_repository import BaseRepository

class ReminderRepository(BaseRepository[Reminder]):
    def __init__(self):
        super().__init__(Reminder)

    def get_pending(self, db: Session) -> List[Reminder]:
        return db.query(self.model).filter(self.model.completed == False).all()

reminder_repo = ReminderRepository()
