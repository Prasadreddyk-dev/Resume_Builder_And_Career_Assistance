from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, index=True, nullable=False)
    target_role = Column(String, nullable=True)
    template_id = Column(String, default="modern-executive")
    status = Column(String, default="draft")  # draft | published
    completion_percentage = Column(Integer, default=0)
    
    # Store dynamic resume content (header, summary, experience, education, skills, custom sections, section ordering)
    content = Column(JSON, nullable=False, default=dict)
    
    # Store styling options (primaryColor, fontPairing, fontSize, lineSpacing, margins)
    styling = Column(JSON, nullable=False, default=dict)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="resumes")
    versions = relationship("ResumeVersion", back_populates="resume", cascade="all, delete-orphan")

class ResumeVersion(Base):
    __tablename__ = "resume_versions"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    version_name = Column(String, nullable=False)
    content = Column(JSON, nullable=False)
    styling = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    resume = relationship("Resume", back_populates="versions")
