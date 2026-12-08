from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from app.core.database import get_db
from app.models.user import User, UserProfile
from app.schemas.user import UserProfileUpdate, UserProfileResponse, UserResponse
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/profile", response_model=UserProfileResponse)
def get_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id, skills=[], education=[], experience=[], settings={})
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

@router.put("/profile", response_model=UserProfileResponse)
def update_user_profile(
    profile_in: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    update_data = profile_in.model_dump(exclude_unset=True)
    update_data.pop("user_id", None)
    update_data.pop("id", None)
    for field, value in update_data.items():
        setattr(profile, field, value)

    for json_field in ["skills", "education", "experience", "settings"]:
        if json_field in update_data:
            flag_modified(profile, json_field)

    db.commit()
    db.refresh(profile)
    return profile
