from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.services.career_assistant import career_assistant_service

router = APIRouter()

@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_career_assistant(
    payload: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    AI Career Assistant endpoint for interactive guidance across:
    1. Resume & Career Assistant ('resume_career')
    2. Company & Interview Assistant ('company_interview')
    Maintains context from previous messages and securely accesses AI.
    """
    message = payload.message.strip()
    if not message:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty."
        )

    # Normalize section
    section = payload.section.strip() if payload.section else "resume_career"

    response = career_assistant_service.generate_response(
        section=section,
        message=message,
        history=payload.history
    )
    return response
