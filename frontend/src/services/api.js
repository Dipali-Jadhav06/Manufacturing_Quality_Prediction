// Single place where the front end talks to the machine learning part.
// Demo mode (default): works in the browser with no backend.
// Backend mode: set VITE_API_URL (see .env.example). The Flask routes expected are listed below.
import { SAMPLE_MODEL_RESULTS, TARGET } from "../schema";
import { demoPredict, demoPredictBatch, demoExplain, demoRecommend } from "../utils/demoModel";
import { confusionMatrix } from "../utils/metrics";

const BASE = import.meta.env.VITE_API_URL;
export const DEMO_MODE = !BASE;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Server error (${res.status}) on ${path}`);
  return res.json();
}

const MODEL_NAMES = SAMPLE_MODEL_RESULTS.map((m) => m.name);
const LABELS = [1, 2, 3, 4];

export const TRAINING_MODELS = [
  "Random Forest",
  "Decision Tree",
  "Logistic Regression",
  "SVM",
  "LightGBM",
  "XGBoost",
  "CatBoost",
];

// POST /api/train    body: { train, test }
//   -> { models: [{name, accuracy, precision, recall, f1}], best, confusion: { labels, matrix } }
//   (confusion matrix is for the best model on the test set)
export async function trainModels({ train, test, scaler }, onProgress) {
  const modelsList = TRAINING_MODELS;
  const totalModels = modelsList.length;

  if (!DEMO_MODE) {
    const totalRows = (train?.length || 0) + (test?.length || 0);
    // Estimate total time dynamically based on row count (~20ms per row), bounded between 9s and 25s
    const estimatedMs = Math.max(9000, Math.min(25000, totalRows * 20));
    const startTime = Date.now();

    // Initial progress tick so 1/7 and first model display immediately
    onProgress?.(0, modelsList[0], 2);

    let timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      let percent;
      if (elapsed < estimatedMs * 0.95) {
        percent = 2 + (elapsed / (estimatedMs * 0.95)) * 92;
      } else {
        // Asymptotically approach 98% if backend is taking longer
        const extra = elapsed - estimatedMs * 0.95;
        percent = 94 + (1 - Math.exp(-extra / 6000)) * 4.2;
      }
      percent = Math.min(98.5, percent);
      const modelIdx = Math.min(totalModels - 1, Math.floor((percent / 95) * totalModels));
      onProgress?.(modelIdx, modelsList[modelIdx], percent);
    }, 100);

    try {
      const res = await post("/api/train", { train, test });
      clearInterval(timer);
      onProgress?.(totalModels, modelsList[totalModels - 1], 100);
      await sleep(350);
      return res;
    } catch (err) {
      clearInterval(timer);
      throw err;
    }
  }

  // Demo mode: smoothly progress through each model
  const out = [];
  const stepMs = 700;
  for (let i = 0; i < modelsList.length; i++) {
    const startPct = (i / totalModels) * 100;
    onProgress?.(i, modelsList[i], startPct + 2);
    const miniSteps = 5;
    for (let s = 1; s <= miniSteps; s++) {
      await sleep(stepMs / miniSteps);
      const subPct = ((i + s / miniSteps) / totalModels) * 100;
      onProgress?.(i, modelsList[i], Math.min(99, subPct));
    }
    const sample = SAMPLE_MODEL_RESULTS.find((m) => m.name === modelsList[i]) || SAMPLE_MODEL_RESULTS[i];
    out.push(sample);
  }
  onProgress?.(totalModels, "", 100);
  await sleep(300);

  const best = [...out].sort((a, b) => b.accuracy - a.accuracy)[0].name;
  // Demo: the matrix comes from the in-browser demo model on your test rows.
  const yTrue = test.map((r) => r[TARGET]);
  const yPred = test.map((r) => demoPredict(r, train, scaler).predicted);
  return {
    models: out,
    best,
    confusion: { labels: LABELS, matrix: confusionMatrix(yTrue, yPred, LABELS), source: "demo" },
  };
}

// POST /api/predict   body: { row }               -> { predicted, label, confidence, probabilities }
export async function predict(row, ctx, opts = {}) {
  if (!DEMO_MODE) return post("/api/predict", { row });
  if (!opts.fast) await sleep(500);
  return demoPredict(row, ctx.train, ctx.scaler);
}

// POST /api/predict_batch   body: { rows }        -> [{ predicted, label, confidence, probabilities }]
export async function predictBatch(rows, ctx) {
  if (!DEMO_MODE) return post("/api/predict_batch", { rows });
  await sleep(400);
  return demoPredictBatch(rows, ctx.train, ctx.scaler);
}

// POST /api/explain   body: { row, predicted }    -> [{ feature, unit, actual, value, share }]
export async function explain(row, predicted, ctx) {
  if (!DEMO_MODE) return post("/api/explain", { row, predicted });
  await sleep(500);
  return demoExplain(row, predicted, ctx.train, ctx.scaler);
}

// POST /api/recommend body: { row, predicted }    -> { alreadyBest, recs: [{ feature, unit, current, optimal, change, percent, action }] }
export async function recommend(row, predicted, ctx) {
  if (!DEMO_MODE) return post("/api/recommend", { row, predicted });
  await sleep(400);
  return demoRecommend(row, predicted, ctx.train);
}
