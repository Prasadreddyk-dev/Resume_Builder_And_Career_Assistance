import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.services.interview_generator import interview_service

client = TestClient(app)

def test_interview_service_generation_structure():
    mock_resume_content = {
        "summary": "Full Stack Engineer with 4 years experience in Python, React, PostgreSQL, and AWS.",
        "skills": ["Python", "React", "PostgreSQL", "AWS", "Docker", "FastAPI"],
        "projects": [
            {
                "title": "E-Commerce Microservices",
                "description": "High-throughput store with real-time inventory management."
            }
        ],
        "experience": [
            {
                "position": "Senior Developer",
                "company": "Tech Corp",
                "description": "Led backend team building REST APIs."
            }
        ]
    }

    questions = interview_service.generate_interview(
        resume_content=mock_resume_content,
        target_role="Senior Full Stack Engineer",
        difficulty="Medium"
    )

    # 1. Total questions MUST be exactly 20 (not 25)
    assert len(questions) == 20

    # 2. Check each question has required JSON fields: id, question, category, difficulty, skill_tag, model_answer
    categories = set()
    for q in questions:
        assert q.id
        assert q.question
        assert q.category
        assert q.difficulty in ["Easy", "Medium", "Hard", "Mixed"]
        assert q.skill_tag
        assert q.model_answer
        categories.add(q.category)

    # 3. Dynamic categories mix (not fixed 5/5/5/5/5 split)
    assert len(categories) > 3


def test_interview_service_evaluate_answer():
    question = "How do you handle database indexing and optimization in PostgreSQL?"
    user_answer = "Um, like we looked at the query plan with explain analyze and uh added composite B-Tree indexes."

    result = interview_service.evaluate_answer(
        question=question,
        user_answer=user_answer,
        category="Database Engineering",
        difficulty="Medium",
        skill_tag="PostgreSQL",
        model_answer="Use EXPLAIN ANALYZE, composite B-tree indexes, and monitor buffer cache hits."
    )

    # Check verdict and points
    assert result["verdict"] in ["Correct", "Partially Correct", "Incorrect"]
    assert isinstance(result["correct_points"], list)
    assert isinstance(result["missing_points"], list)
    assert isinstance(result["wrong_points"], list)
    assert isinstance(result["improved_answer"], str)
    assert 0.0 <= result["score"] <= 10.0

    # Check feedback components
    assert result["what_was_good"]
    assert result["what_was_missing"]
    assert result["improved_sentence"]

    # Check filler words count (um: 1, uh: 1, like: 1, total: 3)
    fillers = result["filler_word_count"]
    assert fillers["um"] == 1
    assert fillers["uh"] == 1
    assert fillers["like"] == 1
    assert fillers["total"] == 3


def test_api_generate_and_evaluate_interview_flow():
    unique_suffix = str(uuid.uuid4())[:8]
    test_email = f"interview_tester_{unique_suffix}@example.com"

    # 1. Register a test user
    reg_res = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "password": "Password123!",
        "full_name": "Interview Tester"
    })
    assert reg_res.status_code == 200, f"Registration failed: {reg_res.json()}"
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create a test resume
    res_res = client.post("/api/v1/resumes", headers=headers, json={
        "title": "Backend Dev Resume",
        "target_role": "Backend Engineer",
        "content": {
            "summary": "Experienced Python & PostgreSQL Developer",
            "skills": ["Python", "FastAPI", "PostgreSQL", "Redis"],
            "projects": [{"title": "Data Pipeline", "description": "ETL pipeline"}],
            "experience": [{"position": "Backend Engineer", "company": "Data Inc"}]
        }
    })
    resume_id = res_res.json()["id"]

    # 3. Call interview question generator endpoint
    gen_res = client.post("/api/v1/interviews/generate", headers=headers, json={
        "resume_id": resume_id,
        "target_role": "Lead Backend Engineer",
        "difficulty": "Hard"
    })

    assert gen_res.status_code == 200
    data = gen_res.json()

    assert data["resume_id"] == resume_id
    assert data["target_role"] == "Lead Backend Engineer"
    assert data["difficulty"] == "Hard"
    assert data["total_questions"] == 20
    assert len(data["questions"]) == 20

    first_q = data["questions"][0]
    assert first_q["id"] == "q_1"
    assert "question" in first_q
    assert "category" in first_q
    assert "difficulty" in first_q
    assert "skill_tag" in first_q
    assert "model_answer" in first_q

    # 4. Call evaluation endpoint
    eval_res = client.post("/api/v1/interviews/evaluate", headers=headers, json={
        "question_id": first_q["id"],
        "question": first_q["question"],
        "user_answer": "Um, in our microservices we like separated the domain logic and uh handled async jobs with celery.",
        "category": first_q["category"],
        "difficulty": first_q["difficulty"],
        "skill_tag": first_q["skill_tag"],
        "model_answer": first_q["model_answer"]
    })

    assert eval_res.status_code == 200
    eval_data = eval_res.json()
    assert eval_data["verdict"] in ["Correct", "Partially Correct", "Incorrect"]
    assert 0.0 <= eval_data["score"] <= 10.0
    assert isinstance(eval_data["correct_points"], list)
    assert isinstance(eval_data["missing_points"], list)
    assert isinstance(eval_data["wrong_points"], list)
    assert eval_data["improved_answer"]
    assert eval_data["what_was_good"]
    assert eval_data["what_was_missing"]
    assert eval_data["improved_sentence"]
    assert eval_data["filler_word_count"]["total"] == 3
    assert eval_data["filler_word_count"]["um"] == 1
    assert eval_data["filler_word_count"]["uh"] == 1
    assert eval_data["filler_word_count"]["like"] == 1
