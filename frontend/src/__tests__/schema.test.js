import test from "node:test";
import assert from "node:assert/strict";
import {
  TARGET,
  CLASSES,
  BEST_CLASS,
  FEATURES,
  FEATURE_NAMES,
  REQUIRED_COLUMNS,
  SAMPLE_MODEL_RESULTS
} from "../schema.js";

test("UT-FE-01: Target label is 'quality' and optimal class is 3", () => {
  assert.equal(TARGET, "quality");
  assert.equal(BEST_CLASS, 3);
  assert.equal(CLASSES[3].label, "Target");
  assert.equal(CLASSES[1].label, "Waste");
});

test("UT-FE-02: All 13 physical sensors are declared with valid unit and range bounds", () => {
  assert.equal(FEATURES.length, 13);
  for (const f of FEATURES) {
    assert.ok(f.name, "Feature name must not be empty");
    assert.ok(f.unit, `Feature ${f.name} must have a unit`);
    assert.ok(f.min < f.max, `Feature ${f.name} min (${f.min}) must be less than max (${f.max})`);
    assert.ok(f.weight > 0, `Feature ${f.name} weight must be positive`);
  }
});

test("UT-FE-03: REQUIRED_COLUMNS contains all 13 features plus the target variable", () => {
  assert.equal(FEATURE_NAMES.length, 13);
  assert.equal(REQUIRED_COLUMNS.length, 14);
  assert.ok(REQUIRED_COLUMNS.includes("quality"));
  assert.ok(REQUIRED_COLUMNS.includes("Melt temperature"));
  assert.ok(REQUIRED_COLUMNS.includes("APVs - Specific injection pressure peak value"));
});

test("UT-FE-04: Comparative models evaluation includes 7 standard algorithms", () => {
  assert.equal(SAMPLE_MODEL_RESULTS.length, 7);
  const names = SAMPLE_MODEL_RESULTS.map((m) => m.name);
  assert.ok(names.includes("Random Forest"));
  assert.ok(names.includes("XGBoost"));
  assert.ok(names.includes("CatBoost"));
  assert.ok(names.includes("Logistic Regression"));
});
