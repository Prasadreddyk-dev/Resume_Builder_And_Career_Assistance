from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.user import User
from app.models.resume import Resume, ResumeVersion
from app.schemas.resume import ResumeCreate, ResumeUpdate, ResumeResponse, ResumeVersionResponse
from app.api.deps import get_current_user

router = APIRouter()

DEFAULT_RESUME_CONTENT = {
    "personalInfo": {
        "fullName": "Jane Doe",
        "email": "jane.doe@example.com",
        "phone": "+1 (555) 234-5678",
        "location": "San Francisco, CA",
        "title": "Senior Full-Stack Software Engineer",
        "website": "https://janedoe.dev",
        "github": "https://github.com/janedoe",
        "linkedin": "https://linkedin.com/in/janedoe"
    },
    "summary": "Passionate and result-driven Senior Software Engineer with 6+ years of experience architecting scalable web applications, microservices, and AI integrations. Proven track record of leading cross-functional teams and shipping high-impact products.",
    "sectionOrder": ["personalInfo", "summary", "experience", "education", "skills", "projects", "certifications"],
    "experience": [
        {
            "id": "exp-1",
            "company": "Apex Cloud Systems",
            "position": "Senior Software Engineer",
            "location": "San Francisco, CA",
            "startDate": "2022-03",
            "endDate": "Present",
            "current": True,
            "description": "Architected high-throughput microservices reducing API latency by 42% across 2M daily active users. Mentored 5 junior engineers and established automated CI/CD deployment pipelines."
        },
        {
            "id": "exp-2",
            "company": "Nexus Technologies",
            "position": "Full-Stack Developer",
            "location": "San Jose, CA",
            "startDate": "2019-06",
            "endDate": "2022-02",
            "current": False,
            "description": "Developed React dashboard applications with Tailwind CSS and FastAPI backend services. Integrated OAuth2 authentication and optimized PostgreSQL database queries."
        }
    ],
    "education": [
        {
            "id": "edu-1",
            "institution": "University of California, Berkeley",
            "degree": "B.S. in Computer Science",
            "location": "Berkeley, CA",
            "startDate": "2015-08",
            "endDate": "2019-05",
            "gpa": "3.85 / 4.0"
        }
    ],
    "skills": [
        {"name": "React & TypeScript", "level": "Expert"},
        {"name": "Python & FastAPI", "level": "Expert"},
        {"name": "Node.js & Express", "level": "Advanced"},
        {"name": "PostgreSQL & Redis", "level": "Advanced"},
        {"name": "Docker & AWS", "level": "Intermediate"},
        {"name": "Tailwind CSS & UI/UX", "level": "Expert"}
    ],
    "projects": [
        {
            "id": "proj-1",
            "title": "CloudMetrics SaaS Platform",
            "description": "Real-time infrastructure monitoring dashboard built with React, WebSockets, and TimescaleDB.",
            "link": "https://github.com/janedoe/cloudmetrics",
            "technologies": ["React", "TypeScript", "FastAPI", "WebSockets"]
        }
    ],
    "certifications": [
        {
            "id": "cert-1",
            "name": "AWS Certified Solutions Architect – Associate",
            "issuer": "Amazon Web Services",
            "date": "2023-04"
        }
    ],
    "customSections": []
}

DEFAULT_RESUME_STYLING = {
    "templateId": "modern-executive",
    "primaryColor": "#2563eb",
    "fontPairing": "Inter",
    "fontSize": "medium",
    "lineSpacing": "normal",
    "margins": "normal"
}

def calculate_completion(content: dict) -> int:
    score = 0
    if content.get("personalInfo", {}).get("fullName"):
        score += 20
    if content.get("summary"):
        score += 15
    if len(content.get("experience", [])) > 0:
        score += 25
    if len(content.get("education", [])) > 0:
        score += 20
    if len(content.get("skills", [])) > 0:
        score += 20
    return min(100, score)

@router.get("", response_model=List[ResumeResponse])
def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.updated_at.desc()).all()

@router.post("", response_model=ResumeResponse)
def create_resume(
    resume_in: ResumeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content = resume_in.content or DEFAULT_RESUME_CONTENT
    styling = resume_in.styling or DEFAULT_RESUME_STYLING
    completion = calculate_completion(content)

    resume = Resume(
        user_id=current_user.id,
        title=resume_in.title,
        target_role=resume_in.target_role or "Software Engineer",
        template_id=resume_in.template_id or "modern-executive",
        status="draft",
        completion_percentage=completion,
        content=content,
        styling=styling
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    # Initial version snapshot
    version = ResumeVersion(
        resume_id=resume.id,
        version_name="Initial Draft",
        content=content,
        styling=styling
    )
    db.add(version)
    db.commit()
    db.refresh(resume)

    return resume

@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume

@router.put("/{resume_id}", response_model=ResumeResponse)
def update_resume(
    resume_id: int,
    resume_in: ResumeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    update_data = resume_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(resume, field, value)

    if resume.content:
        resume.completion_percentage = calculate_completion(resume.content)

    db.commit()
    db.refresh(resume)
    return resume

@router.delete("/{resume_id}")
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted successfully"}

@router.post("/{resume_id}/duplicate", response_model=ResumeResponse)
def duplicate_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    original = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not original:
        raise HTTPException(status_code=404, detail="Resume not found")

    new_resume = Resume(
        user_id=current_user.id,
        title=f"{original.title} (Copy)",
        target_role=original.target_role,
        template_id=original.template_id,
        status="draft",
        completion_percentage=original.completion_percentage,
        content=original.content,
        styling=original.styling
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    return new_resume

@router.post("/{resume_id}/versions", response_model=ResumeVersionResponse)
def create_version_snapshot(
    resume_id: int,
    version_name: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    version = ResumeVersion(
        resume_id=resume.id,
        version_name=version_name,
        content=resume.content,
        styling=resume.styling
    )
    db.add(version)
    db.commit()
    db.refresh(version)
    return version

@router.post("/{resume_id}/restore/{version_id}", response_model=ResumeResponse)
def restore_version(
    resume_id: int,
    version_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    version = db.query(ResumeVersion).filter(ResumeVersion.id == version_id, ResumeVersion.resume_id == resume_id).first()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

    resume.content = version.content
    resume.styling = version.styling
    resume.completion_percentage = calculate_completion(version.content)

    db.commit()
    db.refresh(resume)
    return resume
