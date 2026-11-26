// Expected dataset format. Column names, typical units and value ranges come from
// the road-lens injection molding dataset (1451 rows). Check the `unit` text
// against your dataset documentation and edit it here if needed.
// `weight` = sqrt(ANOVA F-score) from the preprocessing notebook (used by the demo explanation).

export const TARGET = "quality";

export const CLASSES = {
  1: { label: "Waste", color: "#dc2626" },
  2: { label: "Acceptable", color: "#d97706" },
  3: { label: "Target", color: "#16a34a" },
  4: { label: "Inefficient", color: "#7c3aed" },
};
export const BEST_CLASS = 3; // "Target" is the quality we want

export const FEATURES = [
  { name: "Melt temperature", unit: "°C", min: 81.747, max: 155.032, weight: Math.sqrt(18.16) },
  { name: "Mold temperature", unit: "°C", min: 78.409, max: 82.159, weight: Math.sqrt(300.2) },
  { name: "time_to_fill", unit: "s", min: 6.084, max: 11.232, weight: Math.sqrt(271.17) },
  { name: "ZDx - Plasticizing time", unit: "s", min: 2.78, max: 6.61, weight: Math.sqrt(217.02) },
  { name: "ZUx - Cycle time", unit: "s", min: 74.78, max: 75.79, weight: Math.sqrt(9785.26) },
  { name: "SKx - Closing force", unit: "kN", min: 876.7, max: 930.6, weight: Math.sqrt(147.25) },
  { name: "SKs - Clamping force peak value", unit: "kN", min: 894.8, max: 946.5, weight: Math.sqrt(102.65) },
  { name: "Ms - Torque peak value current cycle", unit: "Nm", min: 94.2, max: 130.3, weight: Math.sqrt(12.52) },
  { name: "Mm - Torque mean value current cycle", unit: "Nm", min: 76.5, max: 114.9, weight: Math.sqrt(20.95) },
  { name: "APSs - Specific back pressure peak value", unit: "bar", min: 144.8, max: 150.5, weight: Math.sqrt(31.41) },
  { name: "APVs - Specific injection pressure peak value", unit: "bar", min: 780.5, max: 943.0, weight: Math.sqrt(320.84) },
  { name: "CPn - Screw position at the end of hold pressure", unit: "mm", min: 8.33, max: 9.06, weight: Math.sqrt(213.64) },
  { name: "SVo - Shot volume", unit: "cm³", min: 18.51, max: 19.23, weight: Math.sqrt(220.81) },
];

export const FEATURE_NAMES = FEATURES.map((f) => f.name);
export const REQUIRED_COLUMNS = [...FEATURE_NAMES, TARGET];

// Real test-set results from the sample dataset (macro averages), taken from the training notebook.
export const SAMPLE_MODEL_RESULTS = [
  { name: "Random Forest", accuracy: 0.9347, precision: 0.9352, recall: 0.9314, f1: 0.9327 },
  { name: "XGBoost", accuracy: 0.9313, precision: 0.9323, recall: 0.9283, f1: 0.9296 },
  { name: "CatBoost", accuracy: 0.9313, precision: 0.9353, recall: 0.9280, f1: 0.9299 },
  { name: "LightGBM", accuracy: 0.9278, precision: 0.9277, recall: 0.9256, f1: 0.9264 },
  { name: "SVM", accuracy: 0.9072, precision: 0.9086, recall: 0.9061, f1: 0.9069 },
  { name: "Decision Tree", accuracy: 0.8969, precision: 0.9016, recall: 0.8956, f1: 0.8975 },
  { name: "Logistic Regression", accuracy: 0.8385, precision: 0.8524, recall: 0.8388, f1: 0.8397 },
];

export const MODEL_REASONS = {
  "Random Forest": {
    shortReason: "Highest cross-validated Macro F1 score and test accuracy with lowest prediction variance.",
    detailedReason:
      "Random Forest was selected because its ensemble of 150 de-correlated decision trees effectively models complex non-linear interactions between injection pressures and mold temperatures while resisting sensor noise and overfitting.",
    strengths: ["Non-linear boundary modeling", "Noise resistance on factory floor", "Zero feature scaling sensitivity"],
  },
  "XGBoost": {
    shortReason: "Superior gradient boosting with regularized objective minimizing pseudo-residuals.",
    detailedReason:
      "XGBoost was selected for its high Macro F1 performance. Its sequential gradient boosting trees with L1/L2 regularization provide sharp precision in distinguishing borderline Acceptable cycles from Target parts.",
    strengths: ["Regularized boosting (prevents overfitting)", "High precision on minority classes", "Tree pruning optimization"],
  },
  "CatBoost": {
    shortReason: "Top generalization performance with ordered boosting preventing target leakage.",
    detailedReason:
      "CatBoost was selected for its robust generalization across all 4 quality tiers. Symmetric oblivious trees provide balanced splits and fast inference for high-speed cycle prediction.",
    strengths: ["Oblivious tree architecture", "Zero prediction shift", "Fast real-time inference"],
  },
  "LightGBM": {
    shortReason: "Optimal leaf-wise tree growth capturing subtle multi-sensor threshold anomalies.",
    detailedReason:
      "LightGBM was selected because its gradient-based one-side sampling (GOSS) and histogram-based binning achieve competitive accuracy with minimal computational latency.",
    strengths: ["Leaf-wise split accuracy", "Low memory footprint", "High recall on defect classes"],
  },
  "SVM": {
    shortReason: "Optimal maximum-margin hyperplane in high-dimensional standardized space.",
    detailedReason:
      "Support Vector Machine was selected because its Radial Basis Function (RBF) kernel creates smooth, continuous decision boundaries between quality clusters in normalized parameter space.",
    strengths: ["Effective in high-dimensional feature spaces", "Robust to moderate noise", "Clear geometric separation"],
  },
  "Decision Tree": {
    shortReason: "Direct, human-interpretable orthogonal decision rules for shop-floor operators.",
    detailedReason:
      "Decision Tree was selected as it achieves strong classification accuracy while providing transparent, rule-based logic that operators can inspect on physical machinery without a black box.",
    strengths: ["100% white-box explainability", "Direct operational rule extraction", "Intuitive threshold mapping"],
  },
  "Logistic Regression": {
    shortReason: "Well-calibrated multi-class probability scores across normalized sensor inputs.",
    detailedReason:
      "Logistic Regression was selected for its simplicity, stability, and direct probabilistic calibration. With standardized features, it provides balanced confidence scores without risk of structural overfitting.",
    strengths: ["Probabilistically calibrated scores", "Low computational complexity", "Baseline stability across runs"],
  },
};

export function getModelSelectionReason(modelName, accuracy, f1) {
  const item = MODEL_REASONS[modelName] || {
    shortReason: "Highest overall cross-validated Macro F1 score on unseen testing cycles.",
    detailedReason: `${modelName} achieved the top benchmark score on the validation split.`,
    strengths: ["High accuracy", "Robust generalization"],
  };
  const accText = accuracy != null ? `${(accuracy * 100).toFixed(1)}% accuracy` : "";
  const f1Text = f1 != null ? `${(f1 * 100).toFixed(1)}% Macro F1` : "";
  return {
    ...item,
    scoreSummary: [accText, f1Text].filter(Boolean).join(" and "),
  };
}
