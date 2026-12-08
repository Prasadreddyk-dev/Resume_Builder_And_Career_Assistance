import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_career_assistant_endpoints():
    unique_suffix = str(uuid.uuid4())[:8]
    test_email = f"assistant_tester_{unique_suffix}@example.com"

    # Register user
    reg_res = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "password": "Password123!",
        "full_name": "Assistant Tester"
    })
    assert reg_res.status_code == 200, f"Registration failed: {reg_res.json()}"
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Test Section 1: Resume & Career Assistant
    chat_res1 = client.post("/api/v1/assistant/chat", headers=headers, json={
        "section": "resume_career",
        "message": "How do I optimize my resume for ATS?",
        "history": []
    })
    assert chat_res1.status_code == 200
    data1 = chat_res1.json()
    assert data1["section"] == "resume_career"
    assert "reply" in data1 and len(data1["reply"]) > 10

    # Test Section 2: Company & Interview Assistant
    chat_res2 = client.post("/api/v1/assistant/chat", headers=headers, json={
        "section": "company_interview",
        "message": "How do I answer 'Tell me about yourself' in an interview?",
        "history": [
            {"role": "user", "content": "I am interviewing for a Software Engineer role."}
        ]
    })
    assert chat_res2.status_code == 200
    data2 = chat_res2.json()
    assert data2["section"] == "company_interview"
    assert "reply" in data2 and len(data2["reply"]) > 10
