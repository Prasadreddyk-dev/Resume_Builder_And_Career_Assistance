from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserPasswordChange(BaseModel):
    current_password: str
    new_password: str

class UserForgotPassword(BaseModel):
    email: EmailStr

class UserProfileUpdate(BaseModel):
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    github: Optional[str] = None
    linkedin: Optional[str] = None
    twitter: Optional[str] = None
    summary: Optional[str] = None
    target_job_title: Optional[str] = None
    skills: Optional[List[Any]] = None
    education: Optional[List[Any]] = None
    experience: Optional[List[Any]] = None
    settings: Optional[Dict[str, Any]] = None

class UserProfileResponse(UserProfileUpdate):
    id: int
    user_id: int

    model_config = ConfigDict(from_attributes=True)

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    profile: Optional[UserProfileResponse] = None

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
