import React, { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell } from "recharts";
import { Card, Badge, PageTitle, NavButtons, Guard, DemoBanner, Alert, Button, TableWrap, Th, Td } from "../components/ui.jsx";
import ConfusionMatrix from "../components/ConfusionMatrix.jsx";
import { GLOSSARY } from "../glossary";
import { trainModels } from "../services/api";
import { SAMPLE_MODEL_RESULTS, getModelSelectionReason } from "../schema";

const pct = (v) => (v * 100).toFixed(2) + "%";

export const sortModels = (models) => {
  if (!models || !models.length) return [];
  const hasCV = models.some((m) => m.cvF1 !== undefined && m.cvF1 !== null);
  if (hasCV) {
    return [...models].sort((a, b) => {
      const f1Diff = (b.cvF1 ?? 0) - (a.cvF1 ?? 0);
      if (Math.abs(f1Diff) > 1e-6) return f1Diff;
      return (b.cvAccuracy ?? 0) - (a.cvAccuracy ?? 0);
    });
  }
  return [...models].sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0));
};

export default function Train({ state, update, go, step }) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, current: "Random Forest", percent: 0 });
  const [error, setError] = useState("");
  const t = state.training;
  const total = SAMPLE_MODEL_RESULTS.length;

  const start = async () => {
    setError("");
    setRunning(true);
    setProgress({ done: 0, current: "Random Forest", percent: 2 });
    try {
      const res = await trainModels(
        { train: state.prep.train, test: state.prep.test, scaler: state.prep.scaler },
        (done, current, percent) => setProgress({ done, current, percent })
      );
      const models = sortModels(res.models);
      update({ training: { models, best: res.best, confusion: res.confusion }, sample: null, prediction: null, explanation: null, recs: null, savedId: null });
    } catch (e) {
      setError(e.message || "Training failed.");
    }
    setRunning(false);
  };

  return (
    <>
      <PageTitle
        step={step}
        title="Train and compare models"
        text="Seven classification models are trained on the training data and tested on the unseen test data. The best one is used for prediction."
      />
      <Guard ok={!!state.prep} message="Please finish preprocessing first." goTo={() => go(2)}>
        <DemoBanner>
          the table below shows the real results from our sample dataset. After connecting the backend, models will be trained on your uploaded data.
        </DemoBanner>

        {!t && (
          <Card>
            <p className="mb-3">
              Training set: <b>{state.prep?.train.length}</b> rows. Test set: <b>{state.prep?.test.length}</b> rows.
            </p>
            {running ? (
              <>
                <div className="my-3 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300 ease-out"
                    style={{
                      width: `${progress.percent != null ? progress.percent : Math.min(100, (progress.done / total) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                  <span>
                    {progress.done < total
                      ? `Training ${progress.current} (${progress.done + 1} of ${total})...`
                      : "Finishing..."}
                  </span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {progress.percent != null
                      ? `${Math.round(progress.percent)}%`
                      : `${Math.round((progress.done / total) * 100)}%`}
                  </span>
                </div>
              </>
            ) : (
              <Button onClick={start}>Train all models</Button>
            )}
            {error && <div className="mt-4"><Alert kind="error">{error}</Alert></div>}
          </Card>
        )}

        {t && (() => {
          const sorted = sortModels(t.models);
          const hasCV = sorted.some((m) => m.cvF1 !== undefined && m.cvF1 !== null);
          const bestObj = sorted.find((m) => m.name === t.best);
          const reason = getModelSelectionReason(t.best, bestObj?.accuracy, bestObj?.f1);
          const cvText = (m) =>
            m.cvStd != null
              ? `${(m.cvF1 * 100).toFixed(2)}% ± ${(m.cvStd * 100).toFixed(2)}`
              : `${(m.cvF1 * 100).toFixed(2)}%`;

          return (
            <>
              <Alert kind="success">
                Selected model for prediction: <b>{t.best}</b> ({hasCV ? "highest cross-validated F1 score" : "highest accuracy"}).
              </Alert>

              <div className="mb-5 rounded-2xl border border-green-200 dark:border-green-900/60 bg-gradient-to-r from-green-50/80 via-white to-green-50/40 dark:from-green-950/40 dark:via-slate-800 dark:to-green-950/20 p-5 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-600 text-lg text-white shadow-md shadow-green-500/20">
                      ★
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">
                          Champion Model Selected:
                        </span>
                        <strong className="text-base text-slate-900 dark:text-white">{t.best}</strong>
                        <Badge kind="ok">Rank #1</Badge>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          ({hasCV ? "highest cross-validated F1 score" : reason.scoreSummary || "highest accuracy"})
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {reason.detailedReason}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 shrink-0 pt-2 lg:pt-0">
                    {reason.strengths.map((str) => (
                      <span
                        key={str}
                        className="rounded-lg bg-green-100/70 dark:bg-green-900/40 px-2.5 py-1 text-xs font-medium text-green-800 dark:text-green-200"
                      >
                        ✓ {str}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

            <Card
              title="Model comparison"
              subtitle={
                hasCV
                  ? "Models are ranked by 5-fold cross-validation on the training set. Test set scores are shown for checking only (precision, recall and F1 are macro averages)."
                  : "Test set results (precision, recall and F1 are macro averages)"
              }
            >
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Rank</Th>
                    <Th>Model</Th>
                    {hasCV && (
                      <Th help="Average F1 score from 5-fold cross-validation on the training data. The best model is chosen with this score.">
                        CV F1 (5-fold)
                      </Th>
                    )}
                    <Th help={GLOSSARY.accuracy}>Accuracy</Th>
                    <Th help={GLOSSARY.precision}>Precision</Th>
                    <Th help={GLOSSARY.recall}>Recall</Th>
                    <Th help={GLOSSARY.f1}>F1 score</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((m, i) => {
                    const best = m.name === t.best;
                    const cls = best ? "bg-green-50 dark:bg-green-900/30 font-semibold" : "";
                    return (
                      <tr key={m.name}>
                        <Td className={cls}>{i + 1}</Td>
                        <Td className={cls}>{m.name}</Td>
                        {hasCV && <Td className={cls}>{cvText(m)}</Td>}
                        <Td className={cls}>{pct(m.accuracy)}</Td>
                        <Td className={cls}>{pct(m.precision)}</Td>
                        <Td className={cls}>{pct(m.recall)}</Td>
                        <Td className={cls}>{pct(m.f1)}</Td>
                        <Td className={cls}>{best && <Badge kind="ok">Selected</Badge>}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </TableWrap>
            </Card>

            {t.confusion && (
              <Card
                title={t.confusion.source === "demo" ? "Confusion matrix (demo model)" : `Confusion matrix: ${t.best}`}
                subtitle={
                  t.confusion.source === "demo"
                    ? "Demo: computed with the in-browser demo model on your test rows. The real model's matrix will appear after backend connection."
                    : "Results on the test set"
                }
              >
                <ConfusionMatrix labels={t.confusion.labels} matrix={t.confusion.matrix} />
              </Card>
            )}

            <Card title="Accuracy chart">
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={sorted.map((m) => ({ ...m, accuracy: +(m.accuracy * 100).toFixed(2), f1: +(m.f1 * 100).toFixed(2) }))}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis domain={[70, 100]} unit="%" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="accuracy" name="Accuracy" radius={[6, 6, 0, 0]}>
                    {sorted.map((m) => <Cell key={m.name} fill={m.name === t.best ? "#16a34a" : "#2563eb"} />)}
                  </Bar>
                  <Bar dataKey="f1" name="F1 score" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            </>
          );
        })()}
      </Guard>
      <NavButtons onBack={() => go(2)} onNext={() => go(4)} nextDisabled={!t} nextLabel="Continue to prediction" />
    </>
  );
}
