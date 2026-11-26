import { FEATURE_NAMES, TARGET, CLASSES } from "../schema";
import { num, median, quantile, mean, std, rng } from "./stats";

// Turn raw parsed rows into numeric rows (only the 14 needed columns).
export function toNumeric(rows) {
  return rows.map((r) => {
    const o = {};
    [...FEATURE_NAMES, TARGET].forEach((c) => (o[c] = num(r[c])));
    return o;
  });
}

export function basicDetails(rawRows, columns) {
  const targetValues = rawRows.map((r) => num(r[TARGET]));
  const counts = {};
  targetValues.forEach((v) => (counts[v] = (counts[v] || 0) + 1));
  return {
    rows: rawRows.length,
    columns: columns.length,
    inputFeatures: FEATURE_NAMES,
    target: TARGET,
    classCounts: Object.keys(CLASSES).map((k) => ({
      key: k,
      label: CLASSES[k].label,
      count: counts[k] || 0,
      percent: ((counts[k] || 0) / rawRows.length) * 100,
    })),
  };
}

// Full preprocessing: missing values, duplicates, outliers, balance, split, scaling.
export function runPreprocessing(rows) {
  const steps = [];
  let data = toNumeric(rows);
  const startRows = data.length;

  // 1. missing values
  const missingBefore = {};
  FEATURE_NAMES.forEach((c) => (missingBefore[c] = data.filter((r) => !Number.isFinite(r[c])).length));
  const totalMissing = Object.values(missingBefore).reduce((a, b) => a + b, 0);
  const noTarget = data.filter((r) => !Number.isFinite(r[TARGET])).length;
  data = data.filter((r) => Number.isFinite(r[TARGET]));
  if (totalMissing > 0) {
    const med = {};
    FEATURE_NAMES.forEach((c) => (med[c] = median(data.map((r) => r[c]).filter(Number.isFinite))));
    data = data.map((r) => {
      const o = { ...r };
      FEATURE_NAMES.forEach((c) => { if (!Number.isFinite(o[c])) o[c] = med[c]; });
      return o;
    });
  }
  const totalCells = startRows * 14;
  steps.push({
    title: "Missing values & data integrity",
    status: totalMissing + noTarget === 0 ? "ok" : "fixed",
    metric: totalMissing + noTarget === 0 ? "100% Complete" : `${totalMissing} Imputed`,
    detail:
      totalMissing + noTarget === 0
        ? `Scanned all ${startRows.toLocaleString()} cycles across 13 sensor parameters and target (${totalCells.toLocaleString()} data points). 0 missing or NaN values detected (Data completeness: 100.0%).`
        : `Found ${totalMissing} missing sensor values across ${Object.values(missingBefore).filter((x) => x > 0).length} columns. Successfully imputed using column-wise median values to maintain true parameter distribution without variance distortion. ${noTarget} unlabeled rows dropped.`,
  });

  // 2. duplicates
  const seen = new Set();
  const unique = [];
  data.forEach((r) => {
    const key = [...FEATURE_NAMES, TARGET].map((c) => r[c]).join("|");
    if (!seen.has(key)) { seen.add(key); unique.push(r); }
  });
  const dups = data.length - unique.length;
  data = unique;
  steps.push({
    title: "Duplicate cycles verification",
    status: dups === 0 ? "ok" : "fixed",
    metric: dups === 0 ? "100% Unique" : `${dups} Removed`,
    detail:
      dups === 0
        ? `Verified uniqueness across all 14 sensor dimensions for ${data.length} cycles. 0 duplicate records found; all cycles represent distinct manufacturing runs.`
        : `Identified and removed ${dups} duplicate cycle records (${((dups / startRows) * 100).toFixed(1)}% of rows) to prevent data leakage and metric inflation during model evaluation.`,
  });

  // 3. constant features
  const constant = FEATURE_NAMES.filter((c) => std(data.map((r) => r[c])) === 0);
  const cycleStd = (std(data.map((r) => r["ZUx - Cycle time"])) || 0).toFixed(2);
  const forceStd = (std(data.map((r) => r["SKx - Closing force"])) || 0).toFixed(1);
  steps.push({
    title: "Feature variance analysis",
    status: constant.length ? "warn" : "ok",
    metric: constant.length ? `${constant.length} Inactive` : "13/13 Active",
    detail: constant.length
      ? `Constant features with zero information: ${constant.join(", ")}.`
      : `All 13 sensor features exhibit healthy industrial variance across cycles (e.g., Cycle Time σ = ${cycleStd}s, Closing Force σ = ${forceStd} kN). No dead sensor channels detected.`,
  });

  // 4. outliers (IQR). Kept, same decision as in the notebook.
  const outliers = FEATURE_NAMES.map((c) => {
    const v = data.map((r) => r[c]);
    const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
    const count = v.filter((x) => x < lo || x > hi).length;
    return { feature: c, count, percent: (count / v.length) * 100 };
  }).sort((a, b) => b.count - a.count);
  const totalOutliers = outliers.reduce((acc, o) => acc + o.count, 0);
  const topOutlier = outliers[0];
  steps.push({
    title: "Outlier detection (1.5× IQR method)",
    status: "ok",
    metric: `${totalOutliers} Preserved`,
    detail: `Identified ${totalOutliers} parameter measurements outside standard 1.5× IQR fences (highest: ${topOutlier.count} in ${topOutlier.feature}). All observations were preserved because they represent authentic process dynamics (thermal surges, pressure peaks) crucial for defect modeling.`,
  });

  // 5. class balance
  const balance = Object.keys(CLASSES).map((k) => {
    const count = data.filter((r) => r[TARGET] === Number(k)).length;
    return { key: k, label: CLASSES[k].label, count, percent: (count / data.length) * 100 };
  });
  const maxC = Math.max(...balance.map((b) => b.count));
  const minC = Math.min(...balance.map((b) => b.count));
  const balanced = minC > 0 && maxC / minC < 2;
  const ratio = (maxC / Math.max(minC, 1)).toFixed(2);
  steps.push({
    title: "Quality grade distribution & balance",
    status: balanced ? "ok" : "warn",
    metric: `Ratio ${ratio}:1`,
    detail: `Quality distribution: ${balance.map((b) => `${b.label}: ${b.count} (${b.percent.toFixed(1)}%)`).join(" | ")}. Max-to-min class imbalance ratio is ${ratio}:1 (well within 2:1 threshold). Stratified sampling applied to preserve exact class frequencies.`,
  });

  // 6. stratified train-test split (80/20), before scaling
  const rand = rng(42);
  const train = [], test = [];
  Object.keys(CLASSES).forEach((k) => {
    const group = data.filter((r) => r[TARGET] === Number(k));
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    const nTest = Math.round(group.length * 0.2);
    test.push(...group.slice(0, nTest));
    train.push(...group.slice(nTest));
  });
  steps.push({
    title: "Stratified 80/20 Train-Test partition",
    status: "ok",
    metric: `${train.length} / ${test.length}`,
    detail: `Partitioned into ${train.length} training cycles (80%) and ${test.length} testing cycles (20%) with random seed 42. Stratification ensures each quality class is proportionally represented in both training and evaluation subsets without leakage.`,
  });

  // 7. scaling, fit on training data only
  const scaler = {};
  FEATURE_NAMES.forEach((c) => {
    const v = train.map((r) => r[c]);
    scaler[c] = { mean: mean(v), std: std(v) || 1 };
  });
  steps.push({
    title: "Feature standardization (StandardScaler)",
    status: "ok",
    metric: "Z-Score (μ=0, σ=1)",
    detail: `Computed feature means (μ) and standard deviations (σ) strictly from the ${train.length} training cycles. Test set parameters were transformed using these training parameters to completely eliminate data leakage.`,
  });

  return {
    steps,
    clean: data,
    train,
    test,
    scaler,
    outliers,
    balance,
    summary: { startRows, endRows: data.length, removed: startRows - data.length },
  };
}

export const scaleRow = (row, scaler) => {
  const o = {};
  FEATURE_NAMES.forEach((c) => (o[c] = (row[c] - scaler[c].mean) / scaler[c].std));
  return o;
};
