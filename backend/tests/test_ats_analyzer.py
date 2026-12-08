import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.services.ats_analyzer import DeterministicATSAnalyzer

client = TestClient(app)

def test_deterministic_ats_analyzer_logic():
    analyzer = DeterministicATSAnalyzer()
    
    # Sample resume content matching a Python FastAPI Full Stack position
    sample_resume = {
        "personalInfo": {
            "fullName": "Alice Smith",
            "email": "alice@example.com",
            "phone": "+1 555-987-6543",
            "location": "Seattle, WA",
            "title": "Senior Python Full Stack Engineer"
        },
        "summary": "Experienced Full Stack Engineer with 7 years of building high-performance web applications using Python, FastAPI, React, and PostgreSQL on AWS.",
        "skills": [
            {"name": "Python", "level": "Expert"},
            {"name": "FastAPI", "level": "Expert"},
            {"name": "React", "level": "Advanced"},
            {"name": "PostgreSQL", "level": "Advanced"},
            {"name": "Docker", "level": "Intermediate"},
            {"name": "AWS", "level": "Intermediate"}
        ],
        "experience": [
            {
                "position": "Senior Software Engineer",
                "company": "Tech Corp",
                "startDate": "2021-01",
                "endDate": "Present",
                "description": "Architected microservices using Python and FastAPI, reducing backend API response time by 45% for 100,000 active users. Deployed containers with Docker to AWS."
            }
        ],
        "education": [
            {
                "institution": "University of Washington",
                "degree": "B.S. in Computer Science",
                "startDate": "2014",
                "endDate": "2018"
            }
        ]
    }

    job_description = """
    We are seeking a Senior Python Full Stack Engineer proficient in Python, FastAPI, React, PostgreSQL, Docker, and AWS.
    Responsibilities:
    - Build scalable backend microservices and modern frontend UIs.
    - Optimize database queries and container deployments.
    - Requirements: Bachelor's degree in Computer Science or related field, 5+ years experience.
    """

    result = analyzer.analyze(sample_resume, "Senior Python Full Stack Engineer", job_description)

    assert result.overall_score >= 75
    assert result.keyword_match_score >= 50
    assert result.skills_match_score >= 80
    assert result.experience_relevance_score >= 70
    assert result.education_match_score >= 80
    assert result.completeness_score >= 80
    assert "python" in [k.lower() for k in result.matched_keywords] or "fastapi" in [k.lower() for k in result.matched_keywords]
    assert len(result.formatting_checks) > 0
    assert result.analysis_engine == "deterministic"


def test_empty_resume_ats_analysis():
    analyzer = DeterministicATSAnalyzer()
    empty_resume = {}
    job_description = "Software Developer needing Python and React skills."

    result = analyzer.analyze(empty_resume, "Software Developer", job_description)

    assert result.overall_score < 50
    assert result.completeness_score < 40
    assert len(result.actionable_suggestions) > 0


def test_api_ats_analysis_flow_and_isolation():
    # Setup User A
    suffix_a = str(uuid.uuid4())[:8]
    email_a = f"ats_usera_{suffix_a}@example.com"
    pass_a = "PassUserA123!"
    
    reg_a = client.post("/api/v1/auth/register", json={"email": email_a, "password": pass_a, "full_name": "ATS User A"})
    assert reg_a.status_code == 200
    token_a = reg_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # User A creates Resume
    res_a = client.post("/api/v1/resumes", json={
        "title": "ATS Test Resume",
        "target_role": "Backend Engineer"
    }, headers=headers_a)
    assert res_a.status_code == 200
    resume_a_id = res_a.json()["id"]

    # 1. User A analyzes own resume with valid job description -> 200 OK
    jd_text = "Looking for a Backend Engineer with Python, FastAPI, PostgreSQL, and Docker experience."
    ats_res_a = client.post(f"/api/v1/resumes/{resume_a_id}/analyze-ats", json={
        "job_description": jd_text,
        "target_role": "Backend Engineer"
    }, headers=headers_a)

    assert ats_res_a.status_code == 200
    data_a = ats_res_a.json()
    assert "overall_score" in data_a
    assert "keyword_match_score" in data_a
    assert "skills_match_score" in data_a
    assert "experience_relevance_score" in data_a
    assert "education_match_score" in data_a
    assert "completeness_score" in data_a
    assert isinstance(data_a["matched_keywords"], list)
    assert isinstance(data_a["missing_keywords"], list)
    assert isinstance(data_a["actionable_suggestions"], list)

    # 2. Test empty job description -> 400 Bad Request
    ats_empty_jd = client.post(f"/api/v1/resumes/{resume_a_id}/analyze-ats", json={
        "job_description": "   ",
    }, headers=headers_a)
    assert ats_empty_jd.status_code == 400

    # 3. Setup User B
    suffix_b = str(uuid.uuid4())[:8]
    email_b = f"ats_userb_{suffix_b}@example.com"
    pass_b = "PassUserB123!"

    reg_b = client.post("/api/v1/auth/register", json={"email": email_b, "password": pass_b, "full_name": "ATS User B"})
    assert reg_b.status_code == 200
    token_b = reg_b.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 4. User B attempts to analyze User A's resume -> 404 (Data Isolation Enforcement)
    ats_res_b_access_a = client.post(f"/api/v1/resumes/{resume_a_id}/analyze-ats", json={
        "job_description": jd_text
    }, headers=headers_b)

    assert ats_res_b_access_a.status_code == 404

    # 5. Unauthenticated user attempt -> 401 Unauthorized
    ats_res_unauth = client.post(f"/api/v1/resumes/{resume_a_id}/analyze-ats", json={
        "job_description": jd_text
    })
    assert ats_res_unauth.status_code == 401
