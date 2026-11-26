import pytest
import uuid
from database import get_session
from models import Analysis

def test_full_manufacturing_quality_cycle(client, sample_waste_row, auth_headers):
    """
    IT-E2E-01: End-to-End Smart Manufacturing Workflow:
    Defect Detection -> Root-Cause SHAP Explanation -> Prescriptive Optimization -> Database Audit Trail
    """
    # 1. Step 1: Quality Prediction of incoming factory sensor reading
    pred_res = client.post("/api/predict", json={"row": sample_waste_row}, headers=auth_headers)
    assert pred_res.status_code == 200
    pred = pred_res.get_json()
    assert pred["label"] == "Waste", f"Expected Waste but received {pred['label']}"
    assert pred["predicted"] == 1

    # 2. Step 2: Post-Hoc Explainability via SHAP to determine why it failed
    explain_res = client.post("/api/explain", json={"row": sample_waste_row, "predicted": 1}, headers=auth_headers)
    assert explain_res.status_code == 200
    explanations = explain_res.get_json()
    assert len(explanations) > 0
    top_culprit = explanations[0]["feature"]

    # 3. Step 3: Prescriptive Parameter Recommendation to steer process back to optimal Target quality
    rec_res = client.post("/api/recommend", json={"row": sample_waste_row, "predicted": 1}, headers=auth_headers)
    assert rec_res.status_code == 200
    rec = rec_res.get_json()
    assert len(rec["recs"]) > 0
    # verify counterfactual optimization shifted the predicted label to Target
    assert rec["afterPrediction"]["label"] == "Target"
    assert rec["afterPrediction"]["predicted"] == 3

    # 4. Step 4: Persist the complete analysis report to audit database
    session_id = f"e2e-audit-{uuid.uuid4().hex[:6]}"
    report_payload = {
        "id": session_id,
        "fileName": "production_line_sensor_log.csv",
        "rows": 1,
        "model": "Logistic Regression",
        "accuracy": 0.8354,
        "predicted": rec["afterPrediction"]["predicted"],
        "label": rec["afterPrediction"]["label"],
        "confidence": rec["afterPrediction"]["confidence"],
        "topFeature": top_culprit,
        "snapshot": {
            "initial": pred,
            "top_feature": top_culprit,
            "recommendations": rec["recs"]
        }
    }
    history_res = client.post("/api/history", json=report_payload, headers=auth_headers)
    assert history_res.status_code == 200

    # 5. Step 5: Verify persistent record in history database
    db_session = get_session()
    try:
        saved_record = db_session.query(Analysis).filter(Analysis.id == session_id).first()
        assert saved_record is not None
        assert saved_record.predicted_label == "Target"
        assert saved_record.top_feature == top_culprit
    finally:
        db_session.close()
