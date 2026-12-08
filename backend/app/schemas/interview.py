from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any

class InterviewQuestion(BaseModel):
    id: str = Field(description="Unique question identifier, e.g. q_1")
    question: str = Field(description="The interview question text")
    category: str = Field(description="Question category decided dynamically based on resume and target role")
    difficulty: str = Field(default="Medium", description="Difficulty level: Easy, Medium, Hard")
    skill_tag: str = Field(default="", description="The specific skill, project, or role topic tied to this question")
    model_answer: str = Field(description="Detailed model answer, reasoning, or solution explanation")
    type: Optional[str] = Field(default="practice", description="Question type: practice, coding, conceptual, etc.")
    options: Optional[List[str]] = Field(default=None, description="Optional choices")
    correct_answer: Optional[str] = Field(default=None, description="Optional correct answer")
    explanation: Optional[str] = Field(default=None, description="Detailed explanation (mirrors model_answer)")

    def model_post_init(self, __context: Any) -> None:
        if not self.explanation and self.model_answer:
            self.explanation = self.model_answer
        elif not self.model_answer and self.explanation:
            self.model_answer = self.explanation

class InterviewGenerateRequest(BaseModel):
    resume_id: int = Field(description="ID of the selected resume")
    target_role: Optional[str] = Field(default=None, description="Target job role for customization")
    difficulty: str = Field(default="Medium", description="Overall target difficulty: Easy, Medium, Hard, or Mixed")

class InterviewGenerateResponse(BaseModel):
    resume_id: int
    resume_title: str
    target_role: str
    difficulty: str
    total_questions: int = 20
    categories_breakdown: Dict[str, int]
    questions: List[InterviewQuestion]
    created_at: str

    model_config = ConfigDict(from_attributes=True)

class InterviewFeedbackRequest(BaseModel):
    question_id: Optional[str] = None
    question: str = Field(description="The interview question text")
    user_answer: str = Field(description="The candidate's transcribed or typed answer")
    category: Optional[str] = None
    difficulty: Optional[str] = None
    skill_tag: Optional[str] = None
    model_answer: Optional[str] = None

class InterviewFeedbackResponse(BaseModel):
    verdict: str = Field(description="Verdict: 'Correct', 'Partially Correct', or 'Incorrect'")
    score: float = Field(description="Score between 0 and 10")
    correct_points: List[str] = Field(default_factory=list, description="Points that were correct")
    missing_points: List[str] = Field(default_factory=list, description="Points that were missing or omitted")
    wrong_points: List[str] = Field(default_factory=list, description="Points that were incorrect")
    improved_answer: str = Field(default="", description="An improved model answer")

    # Optional backwards compatibility fields
    what_was_good: Optional[str] = None
    what_was_missing: Optional[str] = None
    improved_sentence: Optional[str] = None
    filler_word_count: Optional[Dict[str, int]] = None

    model_config = ConfigDict(from_attributes=True)
