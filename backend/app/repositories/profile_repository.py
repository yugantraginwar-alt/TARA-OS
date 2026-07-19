from typing import Optional
from sqlalchemy.orm import Session
from app.models.profile import UserProfile
from app.repositories.base_repository import BaseRepository

class ProfileRepository(BaseRepository[UserProfile]):
    def __init__(self):
        super().__init__(UserProfile)

    def get_first_profile(self, db: Session) -> Optional[UserProfile]:
        return db.query(self.model).first()

profile_repo = ProfileRepository()
