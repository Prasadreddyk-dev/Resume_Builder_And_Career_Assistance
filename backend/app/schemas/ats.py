from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class ATSAnalysisRequest(BaseModel):
    job_description: str = Field(..., min_length=1, description="Target job description text")
    target_role: Optional[str] = Field(None, description="Optional target role/title override")

class FormattingCheck(BaseModel):
    rule: str
    passed: bool
    detail: str

class ATSAnalysisResponse(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    keyword_match_score: int = Field(..., ge=0, le=100)
    skills_match_score: int = Field(..., ge=0, le=100)
    experience_relevance_score: int = Field(..., ge=0, le=100)
    education_match_score: int = Field(..., ge=0, le=100)
    completeness_score: int = Field(..., ge=0, le=100)
    
    matched_keywords: List[str] = []
    missing_keywords: List[str] = []
    missing_skills: List[str] = []
    formatting_checks: List[FormattingCheck] = []
    actionable_suggestions: List[str] = []
    analysis_engine: str = "deterministic"
