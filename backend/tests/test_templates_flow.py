import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_four_templates_and_data_preservation():
    unique_suffix = str(uuid.uuid4())[:8]
    email = f"template_test_{unique_suffix}@example.com"
    password = "TemplatePassword123!"
    full_name = "Template Upgrade Tester"

    # 1. Register User
    reg_resp = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "full_name": full_name
    })
    assert reg_resp.status_code == 200
    token = reg_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Test 4 Template IDs listing endpoint
    templates_resp = client.get("/api/v1/templates")
    assert templates_resp.status_code == 200
    templates_list = templates_resp.json()
    assert len(templates_list) == 4
    template_ids = [t["id"] for t in templates_list]
    expected_ids = ["ats-minimal", "modern-professional", "executive", "tech-professional"]
    assert set(template_ids) == set(expected_ids)

    # 3. Create a new resume for each of the 4 templates and verify pre-populated realistic sample data
    for tid in expected_ids:
        create_resp = client.post("/api/v1/resumes", json={
            "title": f"Resume for {tid}",
            "target_role": "Full-Stack Engineer",
            "template_id": tid
        }, headers=headers)
        assert create_resp.status_code == 200
        res = create_resp.json()
        assert res["template_id"] == tid
        content = res["content"]

        # Check sample data complete fields
        assert content["personalInfo"]["fullName"] == full_name
        assert content["personalInfo"]["email"] == email
        assert "summary" in content and len(content["summary"]) > 0
        assert len(content["experience"]) >= 2
        assert len(content["education"]) >= 1
        assert len(content["skills"]) >= 5
        assert len(content["projects"]) >= 1
        assert len(content["certifications"]) >= 1

    # 4. Create single resume and cycle through all 4 templates verifying zero data loss
    create_single = client.post("/api/v1/resumes", json={
        "title": "Switching Test Resume",
        "target_role": "Principal Lead",
        "template_id": "ats-minimal"
    }, headers=headers)
    assert create_single.status_code == 200
    resume_id = create_single.json()["id"]

    # Custom edit to ensure custom edits stay intact across template switches
    custom_content = create_single.json()["content"]
    custom_content["personalInfo"]["fullName"] = "Modified Custom Name"
    custom_content["skills"].append({"name": "GraphQL Architecture", "level": "Expert"})

    update_edit = client.put(f"/api/v1/resumes/{resume_id}", json={
        "title": "Switching Test Resume - Custom",
        "content": custom_content,
        "styling": {"templateId": "ats-minimal", "primaryColor": "#0d9488"}
    }, headers=headers)
    assert update_edit.status_code == 200

    # Switch template_id to all 4 templates sequentially
    for tid in expected_ids:
        switch_resp = client.put(f"/api/v1/resumes/{resume_id}", json={
            "template_id": tid,
            "styling": {"templateId": tid, "primaryColor": "#1e3a8a"}
        }, headers=headers)
        assert switch_resp.status_code == 200
        switched = switch_resp.json()
        assert switched["template_id"] == tid
        assert switched["styling"]["templateId"] == tid
        # Verify custom edits were strictly preserved
        assert switched["content"]["personalInfo"]["fullName"] == "Modified Custom Name"
        assert any(s["name"] == "GraphQL Architecture" for s in switched["content"]["skills"])

    # 5. Verify ATS Checker endpoint on the resume
    ats_resp = client.post(f"/api/v1/resumes/{resume_id}/analyze-ats", json={
        "job_description": "We need a Lead Engineer with Python, React, FastAPI, Docker, and PostgreSQL experience."
    }, headers=headers)
    assert ats_resp.status_code == 200
    ats_data = ats_resp.json()
    assert ats_data["overall_score"] > 0
    assert len(ats_data["formatting_checks"]) > 0
