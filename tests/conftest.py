import os
import sys
import pytest

# Ensure backend and ml_final directories are on sys.path
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(BASE_DIR, "backend")
ML_FINAL_DIR = os.path.join(BASE_DIR, "ml_final")
TEST_DATA_DIR = os.path.join(BASE_DIR, "frontend", "test-data")

if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)
if ML_FINAL_DIR not in sys.path:
    sys.path.insert(0, ML_FINAL_DIR)

import ml_pipeline as ml
import app as backend_app
from database import get_session, hash_pw
from models import User
from routes.auth_routes import generate_token

@pytest.fixture(scope="session")
def test_dirs():
    return {
        "base": BASE_DIR,
        "backend": BACKEND_DIR,
        "ml_final": ML_FINAL_DIR,
        "test_data": TEST_DATA_DIR,
        "artifacts": os.path.join(ML_FINAL_DIR, "ml_artifacts")
    }

@pytest.fixture(scope="session")
def sample_target_row():
    """A realistic sensor telemetry vector representing optimal Class 3 (Target)."""
    return {
        "Melt temperature": 126.137,
        "Mold temperature": 80.098,
        "time_to_fill": 9.607,
        "ZDx - Plasticizing time": 4.637,
        "ZUx - Cycle time": 75.076,
        "SKx - Closing force": 913.348,
        "SKs - Clamping force peak value": 916.837,
        "Ms - Torque peak value current cycle": 115.805,
        "Mm - Torque mean value current cycle": 90.498,
        "APSs - Specific back pressure peak value": 146.794,
        "APVs - Specific injection pressure peak value": 866.466,
        "CPn - Screw position at the end of hold pressure": 8.622,
        "SVo - Shot volume": 18.811
    }

@pytest.fixture(scope="session")
def sample_waste_row():
    """A realistic sensor telemetry vector representing defective Class 1 (Waste)."""
    return {
        "Melt temperature": 98.947,
        "Mold temperature": 80.493,
        "time_to_fill": 6.89,
        "ZDx - Plasticizing time": 3.769,
        "ZUx - Cycle time": 74.959,
        "SKx - Closing force": 901.292,
        "SKs - Clamping force peak value": 912.246,
        "Ms - Torque peak value current cycle": 100.991,
        "Mm - Torque mean value current cycle": 93.394,
        "APSs - Specific back pressure peak value": 146.603,
        "APVs - Specific injection pressure peak value": 822.151,
        "CPn - Screw position at the end of hold pressure": 8.762,
        "SVo - Shot volume": 18.523
    }

@pytest.fixture(scope="session")
def sample_batch(sample_target_row, sample_waste_row):
    return [sample_target_row, sample_waste_row]

@pytest.fixture(scope="session")
def ml_bundle(test_dirs):
    artifacts_path = test_dirs["artifacts"]
    bundle = ml.load_bundle(artifacts_path)
    assert bundle is not None, "Failed to load pre-trained ML bundle"
    return bundle

@pytest.fixture(scope="session")
def app():
    flask_app = backend_app.create_app()
    flask_app.config.update({
        "TESTING": True,
    })
    return flask_app

@pytest.fixture(scope="session")
def client(app):
    return app.test_client()

@pytest.fixture(scope="session")
def auth_headers(app):
    session = get_session()
    user = session.query(User).filter(User.email == "engineer@demo.com").first()
    if not user:
        user = User(
            name="Test Engineer",
            email="engineer@demo.com",
            password_hash=hash_pw("Engineer@123"),
            role="Process Engineer"
        )
        session.add(user)
        session.commit()
    token = generate_token(user)
    session.close()
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
