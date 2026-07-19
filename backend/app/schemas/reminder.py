from typing import Optional
from pydantic import BaseModel, Field

class ReminderBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    dueDate: str = Field(...)  # ISO format string or date string
    recurrence: str = Field("one-time", pattern="^(one-time|daily|weekly|monthly)$")
    category: str = Field("General", max_length=50)
    status: str = Field("pending", pattern="^(pending|completed|missed)$")
    message: Optional[str] = Field(None, max_length=500)

class ReminderCreate(ReminderBase):
    pass

class ReminderUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    dueDate: Optional[str] = None
    completed: Optional[bool] = None
    recurrence: Optional[str] = Field(None, pattern="^(one-time|daily|weekly|monthly)$")
    category: Optional[str] = Field(None, max_length=50)
    status: Optional[str] = Field(None, pattern="^(pending|completed|missed)$")
    message: Optional[str] = Field(None, max_length=500)

class ReminderSchema(ReminderBase):
    id: str
    completed: bool

    class Config:
        from_attributes = True

