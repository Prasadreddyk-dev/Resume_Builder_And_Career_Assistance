import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "version" in data

import uuid

def test_auth_flow():
    unique_suffix = str(uuid.uuid4())[:8]
    test_email = f"authtest_{unique_suffix}@example.com"
    test_password = "SecurePassword123!"
    test_name = "Auth Test User"

    # 1. Register User
    reg_response = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "password": test_password,
        "full_name": test_name
    })
    assert reg_response.status_code == 200
    reg_data = reg_response.json()
    assert "access_token" in reg_data
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == test_email
    assert reg_data["user"]["full_name"] == test_name
    assert reg_data["user"]["profile"] is not None

    # 2. Register Duplicate User (should fail with 400)
    dup_response = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "password": test_password,
        "full_name": test_name
    })
    assert dup_response.status_code == 400
    assert "already exists" in dup_response.json()["detail"]

    # 3. Login User
    login_response = client.post("/api/v1/auth/login", data={
        "username": test_email,
        "password": test_password
    })
    assert login_response.status_code == 200
    login_data = login_response.json()
    assert "access_token" in login_data
    token = login_data["access_token"]

    # 4. Login with incorrect password (should fail with 401)
    bad_login = client.post("/api/v1/auth/login", data={
        "username": test_email,
        "password": "wrongpassword"
    })
    assert bad_login.status_code == 401

    # 5. Fetch /me endpoint with valid token
    me_response = client.get("/api/v1/auth/me", headers={
        "Authorization": f"Bearer {token}"
    })
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == test_email
    assert me_data["full_name"] == test_name
    assert me_data["is_active"] is True

    # 6. Fetch /me endpoint with invalid token (should fail with 401)
    invalid_me = client.get("/api/v1/auth/me", headers={
        "Authorization": "Bearer invalid_token_xyz"
    })
    assert invalid_me.status_code == 401
