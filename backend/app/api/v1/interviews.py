from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from typing import Dict

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.resume import Resume
from app.schemas.interview import (
    InterviewGenerateRequest,
    InterviewGenerateResponse,
    InterviewFeedbackRequest,
    InterviewFeedbackResponse
)
from app.services.interview_generator import interview_service

router = APIRouter()

@router.post("/generate", response_model=InterviewGenerateResponse)
def generate_interview_questions(
    payload: InterviewGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generates exactly 20 personalized, resume-grounded interview questions for the authenticated user's selected resume.
    Category distribution is decided dynamically based on the resume's skills, projects, and target role.
    """
    resume = db.query(Resume).filter(
        Resume.id == payload.resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found or access denied"
        )

    target_role = payload.target_role.strip() if payload.target_role and payload.target_role.strip() else (resume.target_role or "Software Engineer")
    difficulty = payload.difficulty or "Medium"

    # Generate exactly 20 questions grounded in candidate's resume
    questions = interview_service.generate_interview(
        resume_content=resume.content or {},
        target_role=target_role,
        difficulty=difficulty
    )

    categories_breakdown: Dict[str, int] = {}
    for q in questions:
        categories_breakdown[q.category] = categories_breakdown.get(q.category, 0) + 1

    return InterviewGenerateResponse(
        resume_id=resume.id,
        resume_title=resume.title,
        target_role=target_role,
        difficulty=difficulty,
        total_questions=len(questions),
        categories_breakdown=categories_breakdown,
        questions=questions,
        created_at=datetime.now(timezone.utc).isoformat()
    )


@router.post("/evaluate", response_model=InterviewFeedbackResponse)
@router.post("/feedback", response_model=InterviewFeedbackResponse)
def evaluate_interview_answer(
    payload: InterviewFeedbackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Evaluates a candidate's spoken or written answer to an interview question.
    Returns a score out of 10, what was good, what was missing, one improved sentence, and filler-word count.
    """
    if not payload.user_answer or not payload.user_answer.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User answer cannot be empty"
        )

    feedback = interview_service.evaluate_answer(
        question=payload.question,
        user_answer=payload.user_answer,
        category=payload.category,
        difficulty=payload.difficulty,
        skill_tag=payload.skill_tag,
        model_answer=payload.model_answer
    )

    return InterviewFeedbackResponse(
        verdict=feedback.get("verdict", "Partially Correct"),
        score=feedback["score"],
        correct_points=feedback.get("correct_points", []),
        missing_points=feedback.get("missing_points", []),
        wrong_points=feedback.get("wrong_points", []),
        improved_answer=feedback.get("improved_answer", ""),
        what_was_good=feedback.get("what_was_good"),
        what_was_missing=feedback.get("what_was_missing"),
        improved_sentence=feedback.get("improved_sentence"),
        filler_word_count=feedback.get("filler_word_count")
    )
