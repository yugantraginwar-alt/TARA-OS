from typing import List
from sqlalchemy.orm import Session
from app.models.automation_rule import AutomationRule
from app.repositories.base_repository import BaseRepository

class AutomationRuleRepository(BaseRepository[AutomationRule]):
    def __init__(self):
        super().__init__(AutomationRule)

    def get_active(self, db: Session) -> List[AutomationRule]:
        return db.query(self.model).filter(self.model.active == True).all()

    def get_by_trigger(self, db: Session, trigger_type: str) -> List[AutomationRule]:
        return db.query(self.model).filter(self.model.trigger_type == trigger_type, self.model.active == True).all()

automation_rule_repo = AutomationRuleRepository()
