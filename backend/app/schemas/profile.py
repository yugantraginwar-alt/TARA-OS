from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserProfileBase(BaseModel):
    name: str = Field(..., max_length=100, examples=["Yugant"])
    email: EmailStr = Field(..., examples=["yugant@tara-assistant.ai"])
    bio: Optional[str] = Field(None, max_length=1000)
    avatar: Optional[str] = Field("Y", max_length=10)

    # Phase 5: Enriched profile fields
    preferred_language: Optional[str] = Field("Hinglish", max_length=50)
    coding_languages: Optional[str] = Field("", description="Comma-separated list")
    current_projects: Optional[str] = Field("", description="Comma-separated list")
    location: Optional[str] = Field(None, max_length=200)
    interests: Optional[str] = Field("", description="Comma-separated list")
    goals: Optional[str] = Field("", description="Comma-separated list")
    frequently_used_apps: Optional[str] = Field("", description="Comma-separated list")


class UserProfileCreate(UserProfileBase):
    pass


class UserProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[EmailStr] = None
    bio: Optional[str] = Field(None, max_length=1000)
    avatar: Optional[str] = Field(None, max_length=10)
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

