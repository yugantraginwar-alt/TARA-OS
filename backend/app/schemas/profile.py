from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserProfileBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, examples=["User"])
    email: EmailStr = Field(..., examples=["user@local.app"])
    bio: Optional[str] = Field(None, max_length=1000)
    avatar: Optional[str] = Field("U", max_length=10, pattern="^[A-Za-z0-9]$")

    # Phase 5: Enriched profile fields
    preferred_language: Optional[str] = Field("English", max_length=50)
    coding_languages: Optional[str] = Field("", max_length=200, description="Comma-separated list")
    current_projects: Optional[str] = Field("", max_length=200, description="Comma-separated list")
    location: Optional[str] = Field(None, max_length=200)
    interests: Optional[str] = Field("", max_length=200, description="Comma-separated list")
    goals: Optional[str] = Field("", max_length=200, description="Comma-separated list")
    frequently_used_apps: Optional[str] = Field("", max_length=200, description="Comma-separated list")


class UserProfileCreate(UserProfileBase):
    pass


class UserProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    bio: Optional[str] = Field(None, max_length=1000)
    avatar: Optional[str] = Field(None, max_length=10, pattern="^[A-Za-z0-9]$")
    preferred_language: Optional[str] = Field(None, max_length=50)
    coding_languages: Optional[str] = None
    current_projects: Optional[str] = None
    location: Optional[str] = Field(None, max_length=200)
    interests: Optional[str] = None
    goals: Optional[str] = None
    frequently_used_apps: Optional[str] = None


class UserProfileSchema(UserProfileBase):
    id: int

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "name": "Yugant",
                "email": "yugant@tara-assistant.ai",
                "bio": "Full-Stack Developer & AI Enthusiast",
                "avatar": "Y",
                "preferred_language": "Hinglish",
                "coding_languages": "Python,TypeScript,JavaScript",
                "current_projects": "TARA AI Assistant",
                "location": "India",
                "interests": "AI,Music,Gaming",
                "goals": "Build production-grade AI OS",
                "frequently_used_apps": "VS Code,Chrome,Notion"
            }
        }

