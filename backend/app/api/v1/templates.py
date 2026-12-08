from fastapi import APIRouter
from typing import List, Dict, Any

router = APIRouter()

TEMPLATES_DATA: List[Dict[str, Any]] = [
    {
        "id": "ats-minimal",
        "name": "ATS Minimal",
        "category": "ATS Classic",
        "description": "Clean single-column layout engineered for 100% ATS parser accuracy and crisp readability.",
        "badge": "ATS Best",
        "atsScore": 100,
        "previewBg": "from-slate-700 to-slate-900"
    },
    {
        "id": "modern-professional",
        "name": "Modern Professional",
        "category": "Corporate",
        "description": "Modern corporate layout featuring subtle visual hierarchy, clean line accents, and structured sections.",
        "badge": "Popular",
        "atsScore": 98,
        "previewBg": "from-blue-600 to-indigo-700"
    },
    {
        "id": "executive",
        "name": "Executive",
        "category": "Leadership",
        "description": "Premium senior layout with bold header banners and high-impact metric presentation.",
        "badge": "Leadership",
        "atsScore": 96,
        "previewBg": "from-purple-600 to-slate-900"
    },
    {
        "id": "tech-professional",
        "name": "Tech Professional",
        "category": "Engineering",
        "description": "Developer & engineering-focused layout highlighting technical skill badges, GitHub links, and project tech tags.",
        "badge": "Tech Choice",
        "atsScore": 97,
        "previewBg": "from-teal-500 to-emerald-700"
    }
]

@router.get("", response_model=List[Dict[str, Any]])
def list_templates():
    return TEMPLATES_DATA
