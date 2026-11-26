import pytest
from database import hash_pw, check_pw
from routes.auth_routes import generate_token, decode_token
from models import User

def test_password_hashing():
    """UT-SEC-01: Verifies bcrypt generates salted hashes and validates passwords."""
    raw = "StrongPassword@2026"
    hashed = hash_pw(raw)
    assert hashed != raw
    assert check_pw(raw, hashed) is True
    assert check_pw("WrongPassword@999", hashed) is False

def test_jwt_token_lifecycle():
    """UT-SEC-02: Verifies JWT token generation with user claims and accurate decoding."""
    dummy_user = User(
        id=99,
        name="Quality Inspector",
        email="inspector@demo.com",
        role="Quality Engineer"
    )
    token = generate_token(dummy_user)
    assert isinstance(token, str)
    assert len(token) > 20

    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == "99"
    assert payload["email"] == "inspector@demo.com"
    assert payload["role"] == "Quality Engineer"
    assert "exp" in payload

def test_jwt_tampered_token():
    """UT-SEC-03: Verifies that tampered or forged JWT tokens are strictly rejected."""
    dummy_user = User(id=1, email="admin@demo.com", role="Admin")
    token = generate_token(dummy_user)
    
    # Tamper with the signature portion
    parts = token.split(".")
    assert len(parts) == 3
    tampered_token = f"{parts[0]}.{parts[1]}.tampered_signature_xyz"

    decoded = decode_token(tampered_token)
    assert decoded is None

def test_jwt_malformed_token():
    """UT-SEC-04: Verifies rejection of malformed tokens."""
    assert decode_token("not-a-valid-token") is None
    assert decode_token("") is None
