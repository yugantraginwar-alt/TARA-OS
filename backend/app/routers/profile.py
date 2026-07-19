from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.profile import UserProfileSchema, UserProfileUpdate
from app.services.profile_service import profile_service

router = APIRouter(prefix="/profile", tags=["User Calibration Profile"])


@router.get("", response_model=UserProfileSchema)
def get_user_profile(db: Session = Depends(get_db)):
    """Fetch the active TARA owner profile details."""
    profile = profile_service.get_profile(db)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile could not be retrieved."
        )
    return profile


@router.put("", response_model=UserProfileSchema)
def update_user_profile(request: UserProfileUpdate, db: Session = Depends(get_db)):
    """Full profile update — replaces all updatable fields."""
    profile = profile_service.update_profile(db, request)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found for updating."
        )
    return profile


@router.patch("", response_model=UserProfileSchema)
def patch_user_profile(request: UserProfileUpdate, db: Session = Depends(get_db)):
    """Partial profile update — only provided fields are changed."""
    profile = profile_service.update_profile(db, request)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found for patching."
        )
    return profile

