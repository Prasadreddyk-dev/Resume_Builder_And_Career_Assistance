from fastapi import APIRouter
from typing import List, Dict, Any

router = APIRouter()

TEMPLATES_DATA: List[Dict[str, Any]] = [
    {
        "id": "modern-executive",
        "name": "Modern Executive",
        "category": "Professional",
        "description": "Clean, polished header layout with accent highlights designed for senior tech & executive roles.",
        "badge": "Popular",
        "atsScore": 98,
        "previewBg": "from-blue-600 to-indigo-700"
    },
    {
        "id": "minimalist-standard",
        "name": "Minimalist Standard",
        "category": "ATS Classic",
        "description": "Monochrome single-column traditional layout optimized for high ATS parser accuracy.",
        "badge": "ATS Best",
        "atsScore": 100,
        "previewBg": "from-slate-700 to-slate-900"
    },
    {
        "id": "creative-tech",
        "name": "Creative Tech",
        "category": "Contemporary",
        "description": "Modern multi-column design with badge skill callouts and project highlights for software engineers.",
        "badge": "Trending",
        "atsScore": 95,
        "previewBg": "from-teal-500 to-emerald-700"
    },
    {
        "id": "corporate-classic",
        "name": "Corporate Classic",
        "category": "Traditional",
        "description": "Formal serif accents with prominent company headers and clear timeline dividers.",
        "badge": "Classic",
        "atsScore": 96,
        "previewBg": "from-amber-600 to-yellow-800"
    }
]

@router.get("", response_model=List[Dict[str, Any]])
def list_templates():
    return TEMPLATES_DATA
