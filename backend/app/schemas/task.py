from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    priority: str = Field("medium", pattern="^(low|medium|high)$")
    tags: List[str] = Field(default=[])
    dueDate: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$") # Format: YYYY-MM-DD
    category: str = Field("General", max_length=50)
    recurring: bool = Field(False)
    recurrence_pattern: Optional[str] = Field(None, description="daily, weekly, monthly")

    @field_validator("tags", mode="before")
    @classmethod
    def parse_tags(cls, v):
        if isinstance(v, str):
            if not v:
                return []
            return [t.strip() for t in v.split(",") if t.strip()]
        return v

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    priority: Optional[str] = Field(None, pattern="^(low|medium|high)$")
    tags: Optional[List[str]] = None
    dueDate: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    status: Optional[str] = Field(None, pattern="^(todo|in_progress|completed)$")
    category: Optional[str] = Field(None, max_length=50)
    recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None

class TaskSchema(TaskBase):
    id: str
    status: str = Field(..., pattern="^(todo|in_progress|completed)$")

    class Config:
        from_attributes = True

