import pytest
import json
import uuid
from database import get_session
from models import PredictionLog, Analysis

def test_prediction_auto_logging_in_db(client, sample_target_row, auth_headers):
    """IT-DB-01: Verifies that invoking /api/predict automatically records transaction in MySQL."""
    res = client.post("/api/predict", json={"row": sample_target_row}, headers=auth_headers)
    assert res.status_code == 200
    pred_data = res.get_json()

    session = get_session()
    try:
        latest_log = session.query(PredictionLog).filter(
            PredictionLog.user_email == "engineer@demo.com"
        ).order_by(PredictionLog.id.desc()).first()
        
        assert latest_log is not None
        assert latest_log.predicted_class == pred_data["predicted"]
        assert latest_log.predicted_label == pred_data["label"]
        params = json.loads(latest_log.parameters_json)
        assert params["Melt temperature"] == sample_target_row["Melt temperature"]
    finally:
        session.close()

def test_history_save_and_retrieval(client, auth_headers):
    """IT-DB-02: Verifies creating an analysis report record and retrieving it via /api/history."""
    unique_id = f"test-hist-{uuid.uuid4().hex[:6]}"
    payload = {
        "id": unique_id,
        "fileName": "batch_validation_run.csv",
        "rows": 1451,
        "model": "Random Forest",
        "accuracy": 0.9347,
        "predicted": 3,
        "label": "Target",
        "confidence": 0.895,
        "topFeature": "APVs - Specific injection pressure peak value"
    }

    # Save to history
    save_res = client.post("/api/history", json=payload, headers=auth_headers)
    assert save_res.status_code == 200

    # Retrieve history
    get_res = client.get("/api/history", headers=auth_headers)
    assert get_res.status_code == 200
    items = get_res.get_json()
    assert any(item["id"] == unique_id for item in items)
