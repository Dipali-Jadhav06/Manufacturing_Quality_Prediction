import os
import pytest
import pandas as pd
import numpy as np
import ml_pipeline as ml
from sklearn.tree import DecisionTreeClassifier

def test_dataset_validation_valid(test_dirs):
    """UT-ML-01: Valid dataset is recognized and passes all checks."""
    csv_path = os.path.join(test_dirs["test_data"], "1_valid_dataset.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is True
    assert len(res["errors"]) == 0
    assert len(res["columns"]) == len(ml.FEATURES)

def test_dataset_validation_invalid_column_name(test_dirs):
    """UT-ML-02: Rejects dataset with incorrect column capitalization."""
    csv_path = os.path.join(test_dirs["test_data"], "3_invalid_wrong_column_name.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is False
    assert any("written exactly as" in err or "missing" in err.lower() for err in res["errors"])

def test_dataset_validation_wrong_unit(test_dirs):
    """UT-ML-03: Flags physical sensor range mismatch (e.g. Fahrenheit instead of Celsius)."""
    csv_path = os.path.join(test_dirs["test_data"], "4_invalid_wrong_unit_fahrenheit.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is False
    assert any("different unit" in err or "outside" in err for err in res["errors"])

def test_dataset_validation_invalid_quality_labels(test_dirs):
    """UT-ML-04: Rejects dataset with quality classes outside [1, 2, 3, 4]."""
    csv_path = os.path.join(test_dirs["test_data"], "5_invalid_quality_labels.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is False
    assert any("quality" in err.lower() for err in res["errors"])

def test_dataset_validation_missing_feature(test_dirs):
    """UT-ML-05: Catches missing critical sensor parameter column."""
    csv_path = os.path.join(test_dirs["test_data"], "6_invalid_missing_column.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is False
    assert any("missing" in err.lower() for err in res["errors"])

def test_dataset_validation_too_few_rows(test_dirs):
    """UT-ML-06: Rejects dataset with fewer than 100 industrial cycles."""
    csv_path = os.path.join(test_dirs["test_data"], "7_invalid_too_few_rows.csv")
    df = ml.load_dataset(csv_path)
    res = ml.validate_dataset(df)
    assert res["ok"] is False
    assert any("at least 100 rows" in err.lower() for err in res["errors"])

def test_dataset_cleaning_imputation_and_duplicates(test_dirs):
    """UT-ML-07: Verifies median imputation and duplicate elimination."""
    csv_path = os.path.join(test_dirs["test_data"], "2_valid_with_missing_and_duplicates.csv")
    df = ml.load_dataset(csv_path)
    clean_df, steps = ml.clean_dataset(df)
    assert isinstance(clean_df, pd.DataFrame)
    assert clean_df.isna().sum().sum() == 0
    assert clean_df.duplicated().sum() == 0
    assert len(steps) >= 5

def test_zero_based_classifier():
    """UT-ML-08: ZeroBasedClassifier correctly maps 1-based labels to 0-based for gradient boosters."""
    X = np.array([[1.0, 2.0], [2.0, 3.0], [3.0, 4.0], [4.0, 5.0]])
    y = np.array([1, 2, 3, 4])
    base_tree = DecisionTreeClassifier(random_state=42)
    wrapped = ml.ZeroBasedClassifier(base_tree)
    wrapped.fit(X, y)
    preds = wrapped.predict(X)
    assert np.array_equal(preds, y)
    proba = wrapped.predict_proba(X)
    assert proba.shape == (4, 4)

def test_predict_row_schema(ml_bundle, sample_target_row):
    """UT-ML-09: predict_row outputs expected payload schema and probability distribution."""
    res = ml.predict_row(ml_bundle, sample_target_row)
    assert "predicted" in res
    assert "label" in res
    assert "confidence" in res
    assert "probabilities" in res
    assert isinstance(res["predicted"], (int, np.integer))
    assert res["predicted"] in [1, 2, 3, 4]
    assert 0.0 <= res["confidence"] <= 1.0
    assert len(res["probabilities"]) == 4

def test_predict_row_probabilities_sum(ml_bundle, sample_target_row):
    """UT-ML-10: Output probability distribution sums to 1.0."""
    res = ml.predict_row(ml_bundle, sample_target_row)
    total_prob = sum(p["probability"] for p in res["probabilities"])
    assert pytest.approx(total_prob, rel=1e-3) == 1.0

def test_predict_batch(ml_bundle, sample_batch):
    """UT-ML-11: predict_batch returns aligned predictions for array of cycles."""
    results = ml.predict_batch(ml_bundle, sample_batch)
    assert len(results) == len(sample_batch)
    for r in results:
        assert "predicted" in r
        assert "confidence" in r

def test_shap_explanation(ml_bundle, sample_waste_row):
    """UT-ML-12: explain_row generates SHAP feature contributions and relative shares."""
    explanations = ml.explain_row(ml_bundle, sample_waste_row)
    assert isinstance(explanations, list)
    assert len(explanations) == len(ml_bundle["selected_features"])
    first = explanations[0]
    assert "feature" in first
    assert "unit" in first
    assert "actual" in first
    assert "value" in first
    assert "share" in first
    assert first["feature"] in ml_bundle["selected_features"]

def test_counterfactual_recommendations(ml_bundle, sample_waste_row):
    """UT-ML-13: recommend_row generates actionable parameter shifts towards Target class."""
    rec = ml.recommend_row(ml_bundle, sample_waste_row)
    assert "alreadyBest" in rec
    assert "recs" in rec
    assert "afterPrediction" in rec
    assert isinstance(rec["recs"], list)
    assert len(rec["recs"]) > 0
    # verify that recommendations produce a valid afterPrediction
    assert rec["afterPrediction"]["predicted"] in [1, 2, 3, 4]
