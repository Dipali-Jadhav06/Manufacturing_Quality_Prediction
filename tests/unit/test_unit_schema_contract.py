import pytest
import ml_pipeline as ml

def test_sensor_feature_count():
    """UT-SCH-01: Verifies the presence of all 13 physical injection molding telemetry parameters."""
    assert len(ml.FEATURES) == 13
    expected_features = [
        "Melt temperature",
        "Mold temperature",
        "time_to_fill",
        "ZDx - Plasticizing time",
        "ZUx - Cycle time",
        "SKx - Closing force",
        "SKs - Clamping force peak value",
        "Ms - Torque peak value current cycle",
        "Mm - Torque mean value current cycle",
        "APSs - Specific back pressure peak value",
        "APVs - Specific injection pressure peak value",
        "CPn - Screw position at the end of hold pressure",
        "SVo - Shot volume",
    ]
    assert ml.FEATURES == expected_features

def test_feature_ranges_validity():
    """UT-SCH-02: Verifies physical lower and upper bounds are strictly positive and consistent."""
    for feature in ml.FEATURES:
        assert feature in ml.FEATURE_RANGES
        lo, hi = ml.FEATURE_RANGES[feature]
        assert lo > 0.0, f"Lower bound for {feature} must be positive"
        assert hi > lo, f"Upper bound for {feature} must be greater than lower bound"

def test_quality_classes():
    """UT-SCH-03: Verifies multi-class domain mapping (Waste, Acceptable, Target, Inefficient)."""
    assert ml.CLASS_LABELS == {
        1: "Waste",
        2: "Acceptable",
        3: "Target",
        4: "Inefficient"
    }
    assert ml.TARGET_CLASS == 3

def test_top_k_features_parameter():
    """UT-SCH-04: Verifies TOP_K is set to 6 as specified in the project engineering guidance."""
    assert ml.TOP_K == 6
