import pytest
import json
from datetime import datetime
from models import User, Analysis, PredictionLog, DraftAnalysis

def test_user_model_attributes():
    """UT-DB-01: Verifies User entity attributes and representation."""
    user = User(
        name="Operator 1",
        email="operator1@demo.com",
        password_hash="some_hashed_string",
        role="Machine Operator"
    )
    assert user.name == "Operator 1"
    assert user.email == "operator1@demo.com"
    assert user.role == "Machine Operator"
    assert isinstance(user, User)

def test_prediction_log_serialization():
    """UT-DB-02: Verifies PredictionLog stores telemetry JSON and predictions."""
    payload = {"Melt temperature": 125.0, "time_to_fill": 9.5}
    probs = [{"key": 3, "label": "Target", "probability": 0.88}]
    
    log = PredictionLog(
        user_email="engineer@demo.com",
        parameters_json=json.dumps(payload),
        predicted_class=3,
        predicted_label="Target",
        confidence=0.88,
        probabilities_json=json.dumps(probs)
    )
    assert log.predicted_class == 3
    assert log.predicted_label == "Target"
    assert json.loads(log.parameters_json) == payload
    assert json.loads(log.probabilities_json) == probs

def test_analysis_history_model():
    """UT-DB-03: Verifies Analysis model structure for saved audit reports."""
    analysis = Analysis(
        id="session-test-001",
        user_email="student@demo.com",
        file_name="production_batch_a.csv",
        row_count=1451,
        model_name="Random Forest",
        accuracy=0.9347,
        predicted_class=3,
        predicted_label="Target",
        confidence=0.912
    )
    assert analysis.id == "session-test-001"
    assert analysis.row_count == 1451
    assert analysis.model_name == "Random Forest"
    assert analysis.predicted_label == "Target"

def test_draft_analysis_model():
    """UT-DB-04: Verifies DraftAnalysis entity structure for in-progress workflow drafts."""
    draft = DraftAnalysis(
        user_email="engineer@demo.com",
        file_name="work_in_progress.csv",
        step=2,
        draft_json=json.dumps({"selected_model": "CatBoost"})
    )
    assert draft.user_email == "engineer@demo.com"
    assert draft.step == 2
    parsed = json.loads(draft.draft_json)
    assert parsed["selected_model"] == "CatBoost"
