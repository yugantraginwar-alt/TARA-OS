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
                "name": "User",
                "email": "user@local.app",
                "bio": (
                    "I am the default user of TARA AI. "
                    "Please update this profile in the settings to personalize the AI experience."
                ),
                "avatar": "U",
                "preferred_language": "English",
                "coding_languages": "",
                "current_projects": "",
                "location": "",
                "interests": "",
                "goals": "",
                "frequently_used_apps": ""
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
