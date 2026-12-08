from pydantic import BaseModel, Field
from typing import List, Optional

class ChatMessage(BaseModel):
    role: str = Field(..., description="Role: 'user' or 'assistant'")
    content: str = Field(..., description="Message content text")

class AssistantChatRequest(BaseModel):
    section: str = Field(
        default="resume_career",
        description="Active section: 'resume_career' (Resume & Career Assistant) or 'company_interview' (Company & Interview Assistant)"
    )
    message: str = Field(..., min_length=1, description="User's query")
    history: List[ChatMessage] = Field(
        default_factory=list,
        description="Recent conversation message history for context continuity"
    )

class AssistantChatResponse(BaseModel):
    section: str
    reply: str
    is_configured: bool = True
