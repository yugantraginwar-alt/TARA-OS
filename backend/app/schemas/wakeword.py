from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

class WakeWordSettingsBase(BaseModel):
    wake_phrase: str = Field("Hey TARA", min_length=1, max_length=100)
    sensitivity: float = Field(0.5, ge=0.0, le=1.0)
    timeout: int = Field(30, ge=1, le=3600)
    enabled: bool = Field(False)

class WakeWordSettingsUpdate(BaseModel):
    wake_phrase: Optional[str] = Field(None, min_length=1, max_length=100)
    sensitivity: Optional[float] = Field(None, ge=0.0, le=1.0)
    timeout: Optional[int] = Field(None, ge=1, le=3600)
    enabled: Optional[bool] = None

class WakeWordSettingsSchema(WakeWordSettingsBase):
    id: str
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class WakeWordSessionSchema(BaseModel):
    id: str
    session_id: Optional[str] = None
    detected_at: datetime
    speaker_id: str
    status: str

    class Config:
        from_attributes = True

class ListenerStatusSchema(BaseModel):
    id: str
    status: str
    last_seen: datetime
    restart_count: int

    class Config:
        from_attributes = True
