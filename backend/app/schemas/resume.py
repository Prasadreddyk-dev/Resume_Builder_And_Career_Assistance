from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any, List
from datetime import datetime

class ResumeCreate(BaseModel):
    title: str
    target_role: Optional[str] = None
    template_id: Optional[str] = "modern-executive"
    content: Optional[Dict[str, Any]] = None
    styling: Optional[Dict[str, Any]] = None

class ResumeUpdate(BaseModel):
    title: Optional[str] = None
    target_role: Optional[str] = None
    template_id: Optional[str] = None
    status: Optional[str] = None
    completion_percentage: Optional[int] = None
    content: Optional[Dict[str, Any]] = None
    styling: Optional[Dict[str, Any]] = None

class ResumeVersionResponse(BaseModel):
    id: int
    resume_id: int
    version_name: str
    content: Dict[str, Any]
    styling: Dict[str, Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ResumeResponse(BaseModel):
    id: int
    user_id: int
    title: str
    target_role: Optional[str] = None
    template_id: str
    status: str
    completion_percentage: int
    content: Dict[str, Any]
    styling: Dict[str, Any]
    created_at: datetime
    updated_at: datetime
    versions: List[ResumeVersionResponse] = []

    model_config = ConfigDict(from_attributes=True)
