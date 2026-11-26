import pytest
import uuid

def test_api_login_success(client):
    """IT-AUTH-01: Verifies successful authentication returns a valid JWT Bearer token."""
    res = client.post("/api/auth/login", json={
        "email": "engineer@demo.com",
        "password": "Engineer@123"
    })
    assert res.status_code == 200
    data = res.get_json()
    assert "token" in data
    assert "user" in data
    assert data["user"]["email"] == "engineer@demo.com"
    assert data["user"]["role"] == "Process Engineer"

def test_api_login_invalid_credentials(client):
    """IT-AUTH-02: Verifies rejecting invalid credentials with HTTP 401."""
    res = client.post("/api/auth/login", json={
        "email": "engineer@demo.com",
        "password": "WrongPassword999"
    })
    assert res.status_code == 401
    assert "error" in res.get_json()

def test_api_login_missing_fields(client):
    """IT-AUTH-03: Verifies 400 Bad Request when email or password is missing."""
    res = client.post("/api/auth/login", json={"email": "engineer@demo.com"})
    assert res.status_code == 400

def test_api_auth_me_protected_endpoint(client, auth_headers):
    """IT-AUTH-04: Verifies Bearer token authorizes access to protected /me endpoint."""
    res = client.get("/api/auth/me", headers=auth_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert "user" in data
    assert data["user"]["email"] == "engineer@demo.com"

def test_api_auth_me_unauthorized(client):
    """IT-AUTH-05: Verifies rejecting unauthenticated requests to protected endpoints."""
    res = client.get("/api/auth/me")
    assert res.status_code == 401

def test_api_register_new_user(client):
    """IT-AUTH-06: Verifies user registration lifecycle."""
    unique_email = f"user_{uuid.uuid4().hex[:6]}@demo.com"
    res = client.post("/api/auth/register", json={
        "name": "Integration Test User",
        "email": unique_email,
        "password": "IntegrationPassword@123",
        "confirmPassword": "IntegrationPassword@123",
        "role": "Quality Inspector"
    })
    assert res.status_code == 201
    assert "user" in res.get_json()
