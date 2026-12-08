import re
from abc import ABC, abstractmethod
from typing import List, Set, Dict, Any
from app.schemas.ats import ATSAnalysisResponse, FormattingCheck

STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't",
    "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "can",
    "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down",
    "during", "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't", "have", "haven't",
    "having", "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself", "him", "himself",
    "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it", "it's",
    "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", "no", "nor", "not", "of", "off",
    "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own", "same",
    "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such", "than", "that",
    "that's", "the", "their", "theirs", "them", "themselves", "then", "there", "there's", "these", "they",
    "they'd", "they'll", "they're", "they've", "this", "those", "through", "to", "too", "under", "until",
    "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were", "weren't", "what",
    "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's", "whom", "why",
    "why's", "with", "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your",
    "yours", "yourself", "yourselves", "role", "job", "candidate", "responsibilities", "requirements",
    "ability", "experience", "work", "years", "working", "looking", "seeking", "ideal", "successful",
    "team", "company", "position", "opportunity", "environment", "preferred", "qualifications",
    "proficient", "proficiently", "related", "field", "build", "building", "scalable", "modern",
    "strong", "proven", "good", "plus", "must", "knowledge", "understanding", "skills", "ability",
    "including", "across", "using", "well", "new", "high", "low", "best", "practices"
}

COMMON_TECH_SKILLS = {
    "python", "javascript", "typescript", "react", "node.js", "nodejs", "express", "fastapi", "django",
    "flask", "next.js", "nextjs", "vue", "angular", "html", "css", "tailwind", "bootstrap", "sql",
    "postgresql", "postgres", "mysql", "mongodb", "redis", "elasticsearch", "aws", "gcp", "azure",
    "docker", "kubernetes", "ci/cd", "git", "github", "gitlab", "graphql", "rest", "api", "microservices",
    "linux", "system design", "agile", "scrum", "unit testing", "pytest", "jest", "cypress", "selenium",
    "java", "c++", "c#", ".net", "golang", "go", "rust", "ruby", "php", "swift", "kotlin", "flutter",
    "react native", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn", "machine learning",
    "ai", "llm", "genai", "prompt engineering", "langchain", "dbt", "bigquery", "spark", "hadoop",
    "data science", "data engineering", "devops", "cloud", "security", "terraform", "ansible"
}

class BaseATSAnalyzer(ABC):
    """
    Abstract Base Class for ATS Analysis.
    Allows easy plug-and-play switching between Deterministic and Gemini/LLM-based analyzers.
    """
    @abstractmethod
    def analyze(self, resume_content: Dict[str, Any], target_role: str, job_description: str) -> ATSAnalysisResponse:
        pass


class DeterministicATSAnalyzer(BaseATSAnalyzer):
    """
    Deterministic, explainable ATS Analyzer Engine.
    Performs keyword extraction, skills overlap matching, experience relevance scoring,
    education alignment verification, and formatting completeness checks.
    """

    def analyze(self, resume_content: Dict[str, Any], target_role: str, job_description: str) -> ATSAnalysisResponse:
        if not resume_content:
            resume_content = {}

        # 1. Extract text and structured entities from resume
        personal_info = resume_content.get("personalInfo", {})
        summary = resume_content.get("summary", "") or ""
        experiences = resume_content.get("experience", []) or []
        educations = resume_content.get("education", []) or []
        skills_list = resume_content.get("skills", []) or []
        projects = resume_content.get("projects", []) or []
        certifications = resume_content.get("certifications", []) or []

        # Gather resume text content
        exp_text = " ".join([f"{e.get('position', '')} {e.get('company', '')} {e.get('description', '')}" for e in experiences])
        edu_text = " ".join([f"{e.get('degree', '')} {e.get('institution', '')}" for e in educations])
        proj_text = " ".join([f"{p.get('title', '')} {p.get('description', '')} {' '.join(p.get('technologies', []))}" for p in projects])
        cert_text = " ".join([f"{c.get('name', '')} {c.get('issuer', '')}" for c in certifications])
        
        resume_skill_names = set()
        for s in skills_list:
            if isinstance(s, dict) and s.get("name"):
                resume_skill_names.add(s["name"].lower().strip())
            elif isinstance(s, str):
                resume_skill_names.add(s.lower().strip())

        full_resume_text = f"{personal_info.get('title', '')} {summary} {exp_text} {edu_text} {proj_text} {cert_text} {' '.join(resume_skill_names)}".lower()

        # 2. Tokenize and extract keywords from Job Description
        jd_clean = job_description.lower()
        jd_tokens = self._extract_tokens(jd_clean)
        jd_keywords = [t for t in jd_tokens if t not in STOP_WORDS and len(t) > 2]
        
        # Unique JD keywords & frequencies
        jd_keyword_counts: Dict[str, int] = {}
        for kw in jd_keywords:
            jd_keyword_counts[kw] = jd_keyword_counts.get(kw, 0) + 1
        
        top_jd_keywords = sorted(jd_keyword_counts.keys(), key=lambda k: jd_keyword_counts[k], reverse=True)[:30]

        # Extract tech skills mentioned in JD
        jd_tech_skills = set()
        for skill in COMMON_TECH_SKILLS:
            # Match boundary or substring for tech skills
            pattern = r'\b' + re.escape(skill) + r'\b'
            if re.search(pattern, jd_clean):
                jd_tech_skills.add(skill)

        # 3. Calculate Scores

        # A. Keyword Match Score (0-100)
        matched_keywords = []
        missing_keywords = []
        if top_jd_keywords:
            for kw in top_jd_keywords:
                pattern = r'\b' + re.escape(kw) + r'\b'
                if re.search(pattern, full_resume_text):
                    matched_keywords.append(kw)
                else:
                    missing_keywords.append(kw)
            keyword_match_score = int((len(matched_keywords) / len(top_jd_keywords)) * 100)
        else:
            keyword_match_score = 70

        # B. Skills Match Score (0-100)
        matched_skills = []
        missing_skills = []
        if jd_tech_skills:
            for skill in jd_tech_skills:
                # check if skill is in listed resume skills or mentioned in resume text
                is_in_listed_skills = any(skill in r_skill for r_skill in resume_skill_names)
                is_in_text = bool(re.search(r'\b' + re.escape(skill) + r'\b', full_resume_text))
                if is_in_listed_skills or is_in_text:
                    matched_skills.append(skill)
                else:
                    missing_skills.append(skill)
            skills_match_score = int((len(matched_skills) / len(jd_tech_skills)) * 100)
        else:
            # Fallback if no specific tech skills recognized in JD
            skills_match_score = min(100, len(skills_list) * 15)

        # C. Experience Relevance Score (0-100)
        exp_score = 0
        effective_role = (target_role or personal_info.get("title") or "").lower()
        
        # Role/Title match bonus
        if effective_role and (effective_role in jd_clean or any(word in jd_clean for word in effective_role.split() if word not in STOP_WORDS)):
            exp_score += 30
        elif any(e.get("position", "").lower() in jd_clean for e in experiences if e.get("position")):
            exp_score += 25

        # Experience count and depth
        if len(experiences) >= 2:
            exp_score += 30
        elif len(experiences) == 1:
            exp_score += 20

        # Check for quantifiable metrics in experience (numbers, %, $)
        has_metrics = False
        metrics_count = 0
        for e in experiences:
            desc = e.get("description", "")
            matches = re.findall(r'\b\d+(?:[\.,]\d+)?%?|\$\d+|\b\d+\+\b', desc)
            if matches:
                has_metrics = True
                metrics_count += len(matches)
        
        if metrics_count >= 3:
            exp_score += 40
        elif metrics_count >= 1:
            exp_score += 25
        elif exp_text:
            exp_score += 15

        experience_relevance_score = min(100, exp_score)

        # D. Education Match Score (0-100)
        edu_score = 0
        if len(educations) > 0:
            edu_score += 70
            # Check if degree matches JD keywords
            degree_text = " ".join([e.get("degree", "").lower() for e in educations])
            if any(term in jd_clean for term in ["bachelor", "master", "bs", "ms", "phd", "degree", "computer science", "engineering"]):
                if any(term in degree_text for term in ["bachelor", "master", "bs", "ms", "phd", "degree", "computer science", "engineering", "b.s.", "m.s."]):
                    edu_score += 30
                else:
                    edu_score += 10
            else:
                edu_score += 30
        else:
            if any(term in jd_clean for term in ["bachelor", "master", "bs", "ms", "degree"]):
                edu_score = 20
            else:
                edu_score = 50

        education_match_score = min(100, edu_score)

        # E. Completeness & Formatting Checks (0-100)
        formatting_checks: List[FormattingCheck] = []
        completeness_points = 0

        # Check 1: Contact Information
        has_email = bool(personal_info.get("email"))
        has_phone = bool(personal_info.get("phone"))
        has_location = bool(personal_info.get("location"))
        has_name = bool(personal_info.get("fullName"))
        if has_name and has_email and (has_phone or has_location):
            completeness_points += 25
            formatting_checks.append(FormattingCheck(
                rule="Contact Details",
                passed=True,
                detail="Full name, email, and contact details are clearly provided."
            ))
        else:
            formatting_checks.append(FormattingCheck(
                rule="Contact Details",
                passed=False,
                detail="Missing key contact details (ensure full name, email, and phone/location are present)."
            ))

        # Check 2: Professional Summary
        summary_words = len(summary.split())
        if summary_words >= 25:
            completeness_points += 20
            formatting_checks.append(FormattingCheck(
                rule="Professional Summary",
                passed=True,
                detail=f"Comprehensive professional summary provided ({summary_words} words)."
            ))
        elif summary_words > 0:
            completeness_points += 10
            formatting_checks.append(FormattingCheck(
                rule="Professional Summary",
                passed=False,
                detail="Summary is too short. Aim for 30-60 impactful words tailored to your target role."
            ))
        else:
            formatting_checks.append(FormattingCheck(
                rule="Professional Summary",
                passed=False,
                detail="No professional summary found. Adding a targeted summary boosts ATS ranking."
            ))

        # Check 3: Work Experience
        if len(experiences) >= 2:
            completeness_points += 25
            formatting_checks.append(FormattingCheck(
                rule="Work Experience Depth",
                passed=True,
                detail=f"{len(experiences)} detailed work experience roles documented."
            ))
        elif len(experiences) == 1:
            completeness_points += 15
            formatting_checks.append(FormattingCheck(
                rule="Work Experience Depth",
                passed=True,
                detail="1 work experience entry found. Adding additional roles or projects improves score."
            ))
        else:
            formatting_checks.append(FormattingCheck(
                rule="Work Experience Depth",
                passed=False,
                detail="No work experience entries listed. ATS parsers heavily weight professional experience."
            ))

        # Check 4: Quantifiable Results
        if has_metrics:
            completeness_points += 15
            formatting_checks.append(FormattingCheck(
                rule="Measurable Achievements",
                passed=True,
                detail="Contains quantifiable metrics and numbers (% latency, $ revenue, team size)."
            ))
        else:
            formatting_checks.append(FormattingCheck(
                rule="Measurable Achievements",
                passed=False,
                detail="No numbers or metrics found in experience descriptions. Use metrics (e.g. 'reduced latency by 40%') to stand out."
            ))

        # Check 5: Skills Section
        if len(skills_list) >= 5:
            completeness_points += 15
            formatting_checks.append(FormattingCheck(
                rule="Skills Section Structure",
                passed=True,
                detail=f"{len(skills_list)} technical/soft skills structured in skills list."
            ))
        elif len(skills_list) > 0:
            completeness_points += 8
            formatting_checks.append(FormattingCheck(
                rule="Skills Section Structure",
                passed=False,
                detail="Fewer than 5 skills listed. Highlight at least 6-10 core skills matching the job description."
            ))
        else:
            formatting_checks.append(FormattingCheck(
                rule="Skills Section Structure",
                passed=False,
                detail="Skills section is empty."
            ))

        completeness_score = min(100, completeness_points)

        # F. Overall Weighted ATS Score (0-100)
        overall_score = int(
            (keyword_match_score * 0.25) +
            (skills_match_score * 0.25) +
            (experience_relevance_score * 0.20) +
            (education_match_score * 0.15) +
            (completeness_score * 0.15)
        )
        overall_score = max(0, min(100, overall_score))

        # 4. Actionable Improvement Suggestions
        suggestions: List[str] = []

        if missing_skills:
            top_missing_skills = missing_skills[:5]
            suggestions.append(f"Add missing target skills to your skills section: {', '.join(top_missing_skills)}.")

        if not has_metrics:
            suggestions.append("Incorporate numerical impact into experience descriptions (e.g., 'Increased performance by 35%', 'Managed budget of $50k').")

        if summary_words < 25:
            suggestions.append("Expand your professional summary to highlight core competencies and target job keywords.")

        if missing_keywords and len(missing_keywords) > 3:
            sample_keywords = [kw for kw in missing_keywords[:5] if kw not in missing_skills]
            if sample_keywords:
                suggestions.append(f"Optimize experience bullet points by including relevant job keywords: {', '.join(sample_keywords)}.")

        if not has_phone or not has_location:
            suggestions.append("Ensure complete contact information (phone number and location) is listed in the header.")

        if len(educations) == 0:
            suggestions.append("Add your education background, degree, or relevant certification credentials.")

        if overall_score >= 85 and not suggestions:
            suggestions.append("Excellent alignment! Your resume strongly matches the job requirements.")

        return ATSAnalysisResponse(
            overall_score=overall_score,
            keyword_match_score=keyword_match_score,
            skills_match_score=skills_match_score,
            experience_relevance_score=experience_relevance_score,
            education_match_score=education_match_score,
            completeness_score=completeness_score,
            matched_keywords=sorted(list(set(matched_keywords)))[:20],
            missing_keywords=sorted(list(set(missing_keywords)))[:15],
            missing_skills=sorted(list(set(missing_skills)))[:12],
            formatting_checks=formatting_checks,
            actionable_suggestions=suggestions,
            analysis_engine="deterministic"
        )

    def _extract_tokens(self, text: str) -> List[str]:
        # Regex to match words including special programming terms like c++, c#, node.js, .net
        words = re.findall(r'\b[a-z0-9+#.-]{2,}\b', text.lower())
        return words
