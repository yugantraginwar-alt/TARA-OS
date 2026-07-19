from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.automation import (
    AutomationRuleCreate,
    AutomationRuleUpdate,
    AutomationRuleSchema,
    ExecutionLogSchema,
)
from app.services.automation_service import automation_service

router = APIRouter(prefix="/automation", tags=["Automation Engine"])

@router.get("/rules", response_model=List[AutomationRuleSchema])
def get_automation_rules(db: Session = Depends(get_db)):
    """List all active and inactive automation rules."""
    return automation_service.get_rules(db)

@router.post("/rules", response_model=AutomationRuleSchema, status_code=status.HTTP_201_CREATED)
def create_automation_rule(request: AutomationRuleCreate, db: Session = Depends(get_db)):
    """Define a new IF-THEN automation rule."""
    return automation_service.create_rule(db, request)

@router.put("/rules/{rule_id}", response_model=AutomationRuleSchema)
def update_automation_rule(rule_id: str, request: AutomationRuleUpdate, db: Session = Depends(get_db)):
    """Modify configuration parameters for an automation rule."""
    rule = automation_service.update_rule(db, rule_id, request)
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Rule '{rule_id}' not found."
        )
    return rule

@router.delete("/rules/{rule_id}", status_code=status.HTTP_200_OK)
def delete_automation_rule(rule_id: str, db: Session = Depends(get_db)):
    """Delete an automation rule from the database."""
    rule = automation_service.delete_rule(db, rule_id)
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Rule '{rule_id}' not found."
        )
    return {"status": "deleted", "id": rule_id}

@router.get("/logs", response_model=List[ExecutionLogSchema])
def get_execution_logs(limit: int = 100, db: Session = Depends(get_db)):
    """Retrieve cron logs, trigger logs, and rule executions."""
    return automation_service.get_execution_logs(db, limit=limit)
