from typing import Optional
from sqlalchemy.orm import Session
from loguru import logger
from app.models.profile import UserProfile
from app.repositories.profile_repository import profile_repo
from app.schemas.profile import UserProfileUpdate

class ProfileService:
    def get_profile(self, db: Session) -> Optional[UserProfile]:
        logger.info("Fetching user profile info.")
        profile = profile_repo.get_first_profile(db)
        if not profile:
            logger.warning("No user profile found in database. Initializing defaults.")
            profile_data = {
                "name": "Yugant",
                "email": "yugant@tara-assistant.ai",
                "bio": (
                    "My name is Yugant. I enjoy building real AI systems and software from scratch. "
                    "I like solving difficult technical problems and creating products that have real-world impact.\n\n"
                    "When I become stressed, frustrated, or confused, don't only answer technically. "
                    "Understand the situation first, encourage me naturally, then help me solve the problem step by step.\n\n"
                    "Celebrate genuine achievements, keep me accountable to my long-term goals, and help me stay disciplined.\n\n"
                    "Treat me like a trusted teammate—not like a generic chatbot."
                ),
                "avatar": "Y",
                "preferred_language": "Hinglish",
                "coding_languages": "Python, TypeScript, JavaScript, C, C++, SQL, HTML, CSS",
                "current_projects": "TARA AI Assistant, AI Operating System, SaaS Development",
                "location": "Nagpur, Maharashtra, India",
                "interests": "Artificial Intelligence, Cyber Security, Software Development, Entrepreneurship, Cinematography, Video Editing",
                "goals": "Build a production-ready AI operating system, launch a successful SaaS business, become an AI engineer, create impactful products.",
                "frequently_used_apps": "VS Code, Chrome, GitHub, Ollama, Docker, Postman, Figma"
            }
            profile = profile_repo.create(db, obj_in_data=profile_data)
        return profile

    def update_profile(self, db: Session, profile_in: UserProfileUpdate) -> Optional[UserProfile]:
        logger.info("Updating user profile info.")
        profile = profile_repo.get_first_profile(db)
        if not profile:
            logger.error("Attempted to update profile, but none exists.")
            return None

        update_data = profile_in.model_dump(exclude_unset=True)
        return profile_repo.update(db, db_obj=profile, obj_in_data=update_data)

profile_service = ProfileService()
