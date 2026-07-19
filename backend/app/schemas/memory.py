from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class MemoryBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    text: str = Field(..., min_length=1)
    category: str = Field("Preference", pattern="^(Project|Preference|Note|Goal|Fact)$")
    pinned: bool = Field(False)
    importance_score: float = Field(0.5, ge=0.0, le=1.0)
    source: str = Field("user_input", pattern="^(user_input|auto_extracted|voice|import)$")
    tags: str = Field("", description="Comma-separated tag list")


class MemoryCreate(MemoryBase):
    expires_at: Optional[datetime] = Field(None, description="Optional expiry datetime (UTC)")


class MemoryUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    text: Optional[str] = None
    category: Optional[str] = Field(None, pattern="^(Project|Preference|Note|Goal|Fact)$")
    pinned: Optional[bool] = None
    importance_score: Optional[float] = Field(None, ge=0.0, le=1.0)
    source: Optional[str] = None
    tags: Optional[str] = None
    expires_at: Optional[datetime] = None


class MemorySchema(MemoryBase):
    id: str
    date: str
    expires_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class MemorySearchResult(BaseModel):
    id: str
    title: str
    text: str
    category: str
    importance: float
    score: float

