from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

# ------------------------------------------------------------------
# Automation Rule Schemas
# ------------------------------------------------------------------
class AutomationRuleBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    trigger_type: str = Field(..., pattern="^(system_start|reminder_time|task_overdue)$")
    trigger_condition: Optional[str] = Field(None, max_length=500)
    action_type: str = Field(..., pattern="^(greet_user|notification|mark_urgent|desktop_action)$")
    action_value: Optional[str] = Field(None, max_length=1000)
    active: bool = Field(True)

class AutomationRuleCreate(AutomationRuleBase):
    pass

class AutomationRuleUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    trigger_type: Optional[str] = Field(None, pattern="^(system_start|reminder_time|task_overdue)$")
    trigger_condition: Optional[str] = Field(None, max_length=500)
    action_type: Optional[str] = Field(None, pattern="^(greet_user|notification|mark_urgent|desktop_action)$")
    action_value: Optional[str] = Field(None, max_length=1000)
    active: Optional[bool] = None

class AutomationRuleSchema(AutomationRuleBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ------------------------------------------------------------------
# Scheduled Job Schemas
# ------------------------------------------------------------------
class ScheduledJobBase(BaseModel):
    name: str
    job_type: str
    run_at: datetime
    recurrence: Optional[str] = None
    target_id: Optional[str] = None
    status: str = "pending"

class ScheduledJobSchema(ScheduledJobBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

# ------------------------------------------------------------------
# Execution Log Schemas
# ------------------------------------------------------------------
class ExecutionLogBase(BaseModel):
    rule_id: Optional[str] = None
    job_id: Optional[str] = None
    event_name: str
    status: str
    message: Optional[str] = None

class ExecutionLogSchema(ExecutionLogBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True
