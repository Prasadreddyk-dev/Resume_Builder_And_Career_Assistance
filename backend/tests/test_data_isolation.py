import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_user_data_isolation():
    # Setup User A
    suffix_a = str(uuid.uuid4())[:8]
    email_a = f"usera_{suffix_a}@example.com"
    pass_a = "PassUserA123!"
    name_a = "User Alpha"

    reg_a = client.post("/api/v1/auth/register", json={"email": email_a, "password": pass_a, "full_name": name_a})
    assert reg_a.status_code == 200
    token_a = reg_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # User A updates profile
    prof_a = client.put("/api/v1/users/profile", json={
        "phone": "+1 111-111-1111",
        "address": "City Alpha",
        "summary": "Summary of User Alpha"
    }, headers=headers_a)
    assert prof_a.status_code == 200

    # User A creates Resume A1
    res_a1 = client.post("/api/v1/resumes", json={
        "title": "Alpha Resume 1",
        "target_role": "Backend Engineer"
    }, headers=headers_a)
    assert res_a1.status_code == 200
    res_a1_data = res_a1.json()
    id_a1 = res_a1_data["id"]

    # User A creates Version Snapshot for A1
    ver_a1 = client.post(f"/api/v1/resumes/{id_a1}/versions?version_name=v1.0", headers=headers_a)
    assert ver_a1.status_code == 200
    ver_a1_id = ver_a1.json()["id"]

    # Setup User B
    suffix_b = str(uuid.uuid4())[:8]
    email_b = f"userb_{suffix_b}@example.com"
    pass_b = "PassUserB123!"
    name_b = "User Beta"

    reg_b = client.post("/api/v1/auth/register", json={"email": email_b, "password": pass_b, "full_name": name_b})
    assert reg_b.status_code == 200
    token_b = reg_b.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # ISOLATION TEST 1: User B lists resumes -> must NOT see User A's resume
    list_b = client.get("/api/v1/resumes", headers=headers_b)
    assert list_b.status_code == 200
    assert len(list_b.json()) == 0

    # ISOLATION TEST 2: User B attempts to access User A's resume by ID -> 404
    get_b_a1 = client.get(f"/api/v1/resumes/{id_a1}", headers=headers_b)
    assert get_b_a1.status_code == 404

    # ISOLATION TEST 3: User B attempts to update User A's resume by ID -> 404
    put_b_a1 = client.put(f"/api/v1/resumes/{id_a1}", json={"title": "Hacked Title"}, headers=headers_b)
    assert put_b_a1.status_code == 404

    # ISOLATION TEST 4: User B attempts to delete User A's resume by ID -> 404
    del_b_a1 = client.delete(f"/api/v1/resumes/{id_a1}", headers=headers_b)
    assert del_b_a1.status_code == 404

    # ISOLATION TEST 5: User B attempts to duplicate User A's resume by ID -> 404
    dup_b_a1 = client.post(f"/api/v1/resumes/{id_a1}/duplicate", headers=headers_b)
    assert dup_b_a1.status_code == 404

    # ISOLATION TEST 6: User B attempts to create version snapshot on User A's resume -> 404
    ver_b_a1 = client.post(f"/api/v1/resumes/{id_a1}/versions?version_name=hacked", headers=headers_b)
    assert ver_b_a1.status_code == 404

    # ISOLATION TEST 7: User B attempts to restore version on User A's resume -> 404
    rst_b_a1 = client.post(f"/api/v1/resumes/{id_a1}/restore/{ver_a1_id}", headers=headers_b)
    assert rst_b_a1.status_code == 404

    # ISOLATION TEST 8: Profile isolation check
    me_b = client.get("/api/v1/auth/me", headers=headers_b)
    assert me_b.status_code == 200
    assert me_b.json()["email"] == email_b
    assert me_b.json()["profile"]["phone"] is None or me_b.json()["profile"]["phone"] != "+1 111-111-1111"

    prof_b = client.get("/api/v1/users/profile", headers=headers_b)
    assert prof_b.status_code == 200
    assert prof_b.json()["phone"] is None or prof_b.json()["phone"] != "+1 111-111-1111"

    # User B creates Resume B1
    res_b1 = client.post("/api/v1/resumes", json={
        "title": "Beta Resume 1",
        "target_role": "Frontend Developer"
    }, headers=headers_b)
    assert res_b1.status_code == 200
    id_b1 = res_b1.json()["id"]

    # User B lists resumes -> sees only B1
    list_b2 = client.get("/api/v1/resumes", headers=headers_b)
    assert list_b2.status_code == 200
    assert len(list_b2.json()) == 1
    assert list_b2.json()[0]["id"] == id_b1
    assert list_b2.json()[0]["title"] == "Beta Resume 1"

    # User A logs in again & lists resumes -> sees only A1
    login_a = client.post("/api/v1/auth/login", data={"username": email_a, "password": pass_a})
    assert login_a.status_code == 200
    new_token_a = login_a.json()["access_token"]
    new_headers_a = {"Authorization": f"Bearer {new_token_a}"}

    list_a2 = client.get("/api/v1/resumes", headers=new_headers_a)
    assert list_a2.status_code == 200
    assert len(list_a2.json()) == 1
    assert list_a2.json()[0]["id"] == id_a1
    assert list_a2.json()[0]["title"] == "Alpha Resume 1"
