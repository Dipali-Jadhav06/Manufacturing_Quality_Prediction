import pytest

def test_api_health(client):
    """IT-ML-01: Verifies /api/health checks database connection and loaded ML model."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True
    assert "best_model" in data
    assert isinstance(data["selected_features"], list)

def test_api_predict_single(client, sample_target_row, auth_headers):
    """IT-ML-02: Verifies /api/predict correctly processes sensor telemetry and logs prediction."""
    res = client.post("/api/predict", json={"row": sample_target_row}, headers=auth_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert "predicted" in data
    assert "label" in data
    assert "confidence" in data
    assert "probabilities" in data
    assert data["predicted"] in [1, 2, 3, 4]
    assert 0.0 <= data["confidence"] <= 1.0

def test_api_predict_batch(client, sample_batch):
    """IT-ML-03: Verifies /api/predict_batch processes multiple production cycles concurrently."""
    res = client.post("/api/predict_batch", json={"rows": sample_batch})
    assert res.status_code == 200
    data = res.get_json()
    assert isinstance(data, list)
    assert len(data) == len(sample_batch)
    for p in data:
        assert "predicted" in p
        assert "label" in p

def test_api_explain(client, sample_waste_row):
    """IT-ML-04: Verifies /api/explain calculates local SHAP feature attributions."""
    res = client.post("/api/explain", json={"row": sample_waste_row})
    assert res.status_code == 200
    data = res.get_json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "feature" in data[0]
    assert "share" in data[0]

def test_api_recommend(client, sample_waste_row):
    """IT-ML-05: Verifies /api/recommend returns counterfactual parameter shifts to target quality."""
    res = client.post("/api/recommend", json={"row": sample_waste_row})
    assert res.status_code == 200
    data = res.get_json()
    assert "recs" in data
    assert "afterPrediction" in data
    assert isinstance(data["recs"], list)

def test_api_predict_missing_payload(client):
    """IT-ML-06: Verifies /api/predict gracefully handles malformed or empty payloads with HTTP 400."""
    res = client.post("/api/predict", json={})
    assert res.status_code == 400
    assert "error" in res.get_json()
