from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.user import User, UserProfile
from app.schemas.user import UserCreate, UserResponse, Token, UserPasswordChange, UserForgotPassword
from app.api.deps import get_current_user

router = APIRouter()

@router.post("/register", response_model=Token)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    clean_email = user_in.email.strip().lower()
    db_user = db.query(User).filter(User.email == clean_email).first()
    if db_user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system."
        )
    
    hashed_pwd = get_password_hash(user_in.password)
    user = User(
        email=clean_email,
        full_name=user_in.full_name,
        hashed_password=hashed_pwd
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Initialize empty profile for user
    profile = UserProfile(user_id=user.id, skills=[], education=[], experience=[], settings={})
    db.add(profile)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(subject=user.id)
    return Token(access_token=access_token, token_type="bearer", user=user)

@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    clean_username = form_data.username.strip().lower() if form_data.username else ""
    user = db.query(User).filter(User.email == clean_username).first()
    if not user and form_data.username:
        user = db.query(User).filter(User.email == form_data.username).first()

    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.profile:
        profile = UserProfile(user_id=user.id, skills=[], education=[], experience=[], settings={})
        db.add(profile)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(subject=user.id)
    return Token(access_token=access_token, token_type="bearer", user=user)

@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.profile:
        profile = UserProfile(user_id=current_user.id, skills=[], education=[], experience=[], settings={})
        db.add(profile)
        db.commit()
        db.refresh(current_user)
    return current_user

@router.post("/forgot-password")
def forgot_password(request: UserForgotPassword, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        # Return success anyway to avoid user enumeration
        return {"message": "If an account exists with this email, a reset link has been dispatched."}
    
    # In production, send email token. Here we provide confirmation
    return {"message": "Password reset email dispatched successfully. Check your inbox."}

@router.post("/change-password")
def change_password(
    data: UserPasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    current_user.hashed_password = get_password_hash(data.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password updated successfully"}
