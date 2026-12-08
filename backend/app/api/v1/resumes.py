from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from typing import List, Optional
from app.core.database import get_db
from app.models.user import User, UserProfile
from app.models.resume import Resume, ResumeVersion
from app.schemas.resume import ResumeCreate, ResumeUpdate, ResumeResponse, ResumeVersionResponse
from app.schemas.ats import ATSAnalysisRequest, ATSAnalysisResponse
from app.services.ats_analyzer import DeterministicATSAnalyzer
from app.api.deps import get_current_user

router = APIRouter()

DEFAULT_RESUME_CONTENT = {
    "personalInfo": {
        "fullName": "Alex Morgan",
        "email": "alex.morgan@example.com",
        "phone": "+1 (555) 234-5678",
        "location": "San Francisco, CA",
        "title": "Senior Full-Stack Software Engineer",
        "website": "https://alexmorgan.dev",
        "github": "https://github.com/alexmorgan",
        "linkedin": "https://linkedin.com/in/alexmorgan"
    },
    "summary": "Passionate and result-driven Senior Software Engineer with 6+ years of experience architecting scalable web applications, microservices, and AI integrations. Proven track record of leading cross-functional teams, optimizing database queries, and shipping high-impact SaaS products.",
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
            "description": "Architected high-throughput microservices using FastAPI, React, and PostgreSQL, reducing backend API latency by 42% across 2M+ daily active users. Mentored 5 junior engineers and established automated CI/CD deployment pipelines on AWS."
        },
        {
            "id": "exp-2",
            "company": "Nexus Technologies",
            "position": "Full-Stack Developer",
            "location": "San Jose, CA",
            "startDate": "2019-06",
            "endDate": "2022-02",
            "current": False,
            "description": "Developed interactive React dashboard applications with Tailwind CSS and FastAPI backend services. Integrated OAuth2 authentication and optimized PostgreSQL database queries, improving query performance by 35%."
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
            "description": "Real-time infrastructure monitoring dashboard built with React, WebSockets, and TimescaleDB featuring live metrics and automated alerting.",
            "link": "https://github.com/alexmorgan/cloudmetrics",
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
    "templateId": "ats-minimal",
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
    if resume_in.content:
        content = resume_in.content
    else:
        profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
        content = {
            "personalInfo": {
                "fullName": current_user.full_name or DEFAULT_RESUME_CONTENT["personalInfo"]["fullName"],
                "email": current_user.email or DEFAULT_RESUME_CONTENT["personalInfo"]["email"],
                "phone": (profile.phone if profile and profile.phone else DEFAULT_RESUME_CONTENT["personalInfo"]["phone"]),
                "location": (profile.address if profile and profile.address else DEFAULT_RESUME_CONTENT["personalInfo"]["location"]),
                "title": (profile.target_job_title if profile and profile.target_job_title else resume_in.target_role or DEFAULT_RESUME_CONTENT["personalInfo"]["title"]),
                "website": (profile.website if profile and profile.website else DEFAULT_RESUME_CONTENT["personalInfo"]["website"]),
                "github": (profile.github if profile and profile.github else DEFAULT_RESUME_CONTENT["personalInfo"]["github"]),
                "linkedin": (profile.linkedin if profile and profile.linkedin else DEFAULT_RESUME_CONTENT["personalInfo"]["linkedin"]),
                "twitter": (profile.twitter if profile and profile.twitter else "")
            },
            "summary": (profile.summary if profile and profile.summary else DEFAULT_RESUME_CONTENT["summary"]),
            "sectionOrder": ["personalInfo", "summary", "experience", "education", "skills", "projects", "certifications"],
            "experience": (profile.experience if profile and profile.experience else DEFAULT_RESUME_CONTENT["experience"]),
            "education": (profile.education if profile and profile.education else DEFAULT_RESUME_CONTENT["education"]),
            "skills": (profile.skills if profile and profile.skills else DEFAULT_RESUME_CONTENT["skills"]),
            "projects": DEFAULT_RESUME_CONTENT["projects"],
            "certifications": DEFAULT_RESUME_CONTENT["certifications"],
            "customSections": []
        }

    styling = resume_in.styling or DEFAULT_RESUME_STYLING
    if "templateId" not in styling:
        styling["templateId"] = resume_in.template_id or "ats-minimal"
    completion = calculate_completion(content)

    resume = Resume(
        user_id=current_user.id,
        title=resume_in.title,
        target_role=resume_in.target_role or "Software Engineer",
        template_id=resume_in.template_id or "ats-minimal",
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
    update_data.pop("user_id", None)
    update_data.pop("id", None)
    for field, value in update_data.items():
        setattr(resume, field, value)

    if "content" in update_data:
        flag_modified(resume, "content")
    if "styling" in update_data:
        flag_modified(resume, "styling")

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

@router.post("/{resume_id}/analyze-ats", response_model=ATSAnalysisResponse)
def analyze_resume_ats(
    resume_id: int,
    payload: ATSAnalysisRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    job_desc = payload.job_description.strip()
    if not job_desc:
        raise HTTPException(status_code=400, detail="Job description cannot be empty")

    target_role = payload.target_role or resume.target_role or ""

    # Modular analyzer - can be configured or swapped with Gemini/LLM analyzer in future
    analyzer = DeterministicATSAnalyzer()
    analysis_result = analyzer.analyze(
        resume_content=resume.content or {},
        target_role=target_role,
        job_description=job_desc
    )

    return analysis_result

