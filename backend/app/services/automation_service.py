import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from loguru import logger

from app.models.automation_rule import AutomationRule
from app.models.execution_log import ExecutionLog
from app.repositories.automation_rule_repository import automation_rule_repo
from app.repositories.execution_log_repository import execution_log_repo
from app.schemas.automation import AutomationRuleCreate, AutomationRuleUpdate

class AutomationService:
    """
    Service layer for Rule engine configuration and log retrieval.
    """
    def get_rules(self, db: Session) -> List[AutomationRule]:
        logger.info("Listing all automation rules.")
        return automation_rule_repo.get_multi(db)


    def create_rule(self, db: Session, rule_in: AutomationRuleCreate) -> AutomationRule:
        rule_id = f"rule-{uuid.uuid4().hex[:8]}"
        logger.info(f"Creating automation rule '{rule_in.title}' with ID: {rule_id}")
        data = {
            "id": rule_id,
            "title": rule_in.title,
            "trigger_type": rule_in.trigger_type,
            "trigger_condition": rule_in.trigger_condition,
            "action_type": rule_in.action_type,
            "action_value": rule_in.action_value,
            "active": rule_in.active,
        }
        return automation_rule_repo.create(db, obj_in_data=data)

    def update_rule(self, db: Session, id: str, rule_in: AutomationRuleUpdate) -> Optional[AutomationRule]:
        logger.info(f"Updating rule fields for ID: {id}")
        rule = automation_rule_repo.get(db, id=id)
        if not rule:
            logger.warning(f"Rule {id} not found.")
            return None
        
        update_data = rule_in.model_dump(exclude_unset=True)
        return automation_rule_repo.update(db, db_obj=rule, obj_in_data=update_data)

    def delete_rule(self, db: Session, id: str) -> Optional[AutomationRule]:
        logger.info(f"Deleting rule ID: {id}")
        return automation_rule_repo.remove(db, id=id)

    def get_execution_logs(self, db: Session, limit: int = 100) -> List[ExecutionLog]:
        logger.info("Listing automation execution logs.")
        return execution_log_repo.get_latest(db, limit=limit)

automation_service = AutomationService()
