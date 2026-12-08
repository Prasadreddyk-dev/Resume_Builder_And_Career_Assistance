import requests
import uuid

BASE_URL = "http://127.0.0.1:8000/api/v1"

def test_live_http_end_to_end_flow():
    # Generate unique test user
    suffix = str(uuid.uuid4())[:8]
    email = f"e2e_user_{suffix}@example.com"
    password = "SecurePassword123!"
    full_name = "E2E Live Tester"

    # Step 1: Register User
    reg_res = requests.post(f"{BASE_URL}/auth/register", json={
        "email": email,
        "password": password,
        "full_name": full_name
    })
    assert reg_res.status_code == 200, f"Registration failed: {reg_res.text}"
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Step 2: Fetch profile on login / refresh (/auth/me)
    me_res = requests.get(f"{BASE_URL}/auth/me", headers=headers)
    assert me_res.status_code == 200
    user_data = me_res.json()
    assert user_data["email"] == email
    assert user_data["profile"] is not None

    # Step 3: Update Profile Data
    profile_payload = {
        "phone": "+1 (555) 321-9876",
        "address": "San Francisco, CA",
        "website": "https://e2etester.dev",
        "github": "https://github.com/e2etester",
        "linkedin": "https://linkedin.com/in/e2etester",
        "summary": "Senior E2E Test Engineer specialized in full-stack web applications.",
        "target_job_title": "Lead Software Engineer"
    }
    update_prof_res = requests.put(f"{BASE_URL}/users/profile", json=profile_payload, headers=headers)
    assert update_prof_res.status_code == 200
    updated_prof = update_prof_res.json()
    assert updated_prof["phone"] == "+1 (555) 321-9876"
    assert updated_prof["target_job_title"] == "Lead Software Engineer"

    # Step 4: Create Resume (verifying default personalInfo populates from user profile)
    create_res = requests.post(f"{BASE_URL}/resumes", json={
        "title": "Lead Engineer Resume",
        "target_role": "Lead Software Engineer",
        "template_id": "modern-executive"
    }, headers=headers)
    assert create_res.status_code == 200
    resume_data = create_res.json()
    resume_id = resume_data["id"]
    assert resume_data["title"] == "Lead Engineer Resume"
    assert resume_data["content"]["personalInfo"]["fullName"] == full_name
    assert resume_data["content"]["personalInfo"]["email"] == email
    assert resume_data["content"]["personalInfo"]["phone"] == "+1 (555) 321-9876"

    # Step 5: Edit Resume (Auto Save PUT request)
    modified_content = resume_data["content"]
    modified_content["personalInfo"]["fullName"] = "E2E Live Tester Modified"
    modified_content["experience"].append({
        "id": "exp-test-1",
        "company": "Tech Corp",
        "position": "Lead Software Engineer",
        "location": "San Francisco, CA",
        "startDate": "2023-01",
        "endDate": "Present",
        "current": True,
        "description": "Architected backend and frontend services."
    })
    modified_styling = resume_data["styling"]
    modified_styling["primaryColor"] = "#3b82f6"

    save_res = requests.put(f"{BASE_URL}/resumes/{resume_id}", json={
        "title": "Lead Engineer Resume - Updated",
        "content": modified_content,
        "styling": modified_styling
    }, headers=headers)
    assert save_res.status_code == 200
    saved_resume = save_res.json()
    assert saved_resume["title"] == "Lead Engineer Resume - Updated"
    assert saved_resume["content"]["personalInfo"]["fullName"] == "E2E Live Tester Modified"
    assert len(saved_resume["content"]["experience"]) == 3

    # Step 6: Simulate Reload / Re-fetch Resumes
    fetch_res = requests.get(f"{BASE_URL}/resumes", headers=headers)
    assert fetch_res.status_code == 200
    resumes_list = fetch_res.json()
    assert len(resumes_list) == 1
    assert resumes_list[0]["id"] == resume_id
    assert resumes_list[0]["content"]["personalInfo"]["fullName"] == "E2E Live Tester Modified"

    # Step 7: Simulate Logout & Re-login
    login_res = requests.post(f"{BASE_URL}/auth/login", data={
        "username": email,
        "password": password
    })
    assert login_res.status_code == 200
    new_token = login_res.json()["access_token"]
    new_headers = {"Authorization": f"Bearer {new_token}"}

    # Step 8: Verify restored data after login
    restored_me = requests.get(f"{BASE_URL}/auth/me", headers=new_headers)
    assert restored_me.status_code == 200
    assert restored_me.json()["profile"]["phone"] == "+1 (555) 321-9876"

    restored_resumes = requests.get(f"{BASE_URL}/resumes", headers=new_headers)
    assert restored_resumes.status_code == 200
    assert len(restored_resumes.json()) == 1
    assert restored_resumes.json()[0]["title"] == "Lead Engineer Resume - Updated"
    assert restored_resumes.json()[0]["content"]["personalInfo"]["fullName"] == "E2E Live Tester Modified"

if __name__ == "__main__":
    test_live_http_end_to_end_flow()
    print("Live E2E HTTP Persistence Test Passed Successfully!")
