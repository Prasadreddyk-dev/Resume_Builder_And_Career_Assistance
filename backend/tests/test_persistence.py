import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_full_persistence_flow():
    unique_suffix = str(uuid.uuid4())[:8]
    email = f"persist_{unique_suffix}@example.com"
    password = "SecretPassword123!"
    full_name = "Persistence Tester"

    # 1. Register
    reg_resp = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "full_name": full_name
    })
    assert reg_resp.status_code == 200
    token = reg_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Update Profile
    profile_update = {
        "phone": "+1 555-999-8888",
        "address": "Seattle, WA",
        "target_job_title": "Principal Architect",
        "summary": "Experienced architect specializing in distributed systems.",
        "skills": [{"name": "System Architecture", "level": "Expert"}]
    }
    put_profile_resp = client.put("/api/v1/users/profile", json=profile_update, headers=headers)
    assert put_profile_resp.status_code == 200
    p_data = put_profile_resp.json()
    assert p_data["phone"] == "+1 555-999-8888"
    assert p_data["target_job_title"] == "Principal Architect"

    # Fetch Profile to verify persistence
    get_profile_resp = client.get("/api/v1/users/profile", headers=headers)
    assert get_profile_resp.status_code == 200
    assert get_profile_resp.json()["phone"] == "+1 555-999-8888"

    # 3. Create Resume
    create_res_resp = client.post("/api/v1/resumes", json={
        "title": "Architect Resume",
        "target_role": "Principal Architect"
    }, headers=headers)
    assert create_res_resp.status_code == 200
    res_data = create_res_resp.json()
    resume_id = res_data["id"]
    assert res_data["title"] == "Architect Resume"
    assert res_data["content"]["personalInfo"]["fullName"] == full_name
    assert res_data["content"]["personalInfo"]["email"] == email
    assert res_data["content"]["personalInfo"]["phone"] == "+1 555-999-8888"

    # 4. Edit Resume Content & Styling
    updated_content = res_data["content"]
    updated_content["summary"] = "Updated summary for principal architect."
    updated_styling = res_data["styling"]
    updated_styling["primaryColor"] = "#10b981"

    update_resp = client.put(f"/api/v1/resumes/{resume_id}", json={
        "title": "Architect Resume Updated",
        "content": updated_content,
        "styling": updated_styling
    }, headers=headers)
    assert update_resp.status_code == 200
    assert update_resp.json()["title"] == "Architect Resume Updated"
    assert update_resp.json()["content"]["summary"] == "Updated summary for principal architect."
    assert update_resp.json()["styling"]["primaryColor"] == "#10b981"

    # 5. Fetch Resume List
    list_resp = client.get("/api/v1/resumes", headers=headers)
    assert list_resp.status_code == 200
    resumes_list = list_resp.json()
    assert len(resumes_list) >= 1
    assert resumes_list[0]["id"] == resume_id
    assert resumes_list[0]["title"] == "Architect Resume Updated"

    # 6. Version Snapshots
    version_resp = client.post(f"/api/v1/resumes/{resume_id}/versions?version_name=V1.0", headers=headers)
    assert version_resp.status_code == 200
    assert version_resp.json()["version_name"] == "V1.0"
