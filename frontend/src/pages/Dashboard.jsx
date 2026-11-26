import React, { useState, useEffect, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, Stat, Stats, Button, Badge, PageTitle, TableWrap, Th, Td } from "../components/ui.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { loadHistory, fetchUserHistory } from "../services/history";
import { CLASSES } from "../schema";
import { TOTAL_STEPS } from "../components/ui.jsx";

const STEP_NAMES = [
  "Upload dataset",
  "Dataset details",
  "Preprocessing",
  "Train models",
  "Prediction",
  "Explanation",
  "Recommendations",
  "What-if simulator",
  "Export report",
];

export default function Dashboard({ state, unlocked, go, setView, startNew, resumeAnalysis, discardDraft, step }) {
  const { user } = useAuth();
  const [history, setHistory] = useState(() => loadHistory(user));

  useEffect(() => {
    let active = true;
    fetchUserHistory(user).then((list) => {
      if (active && Array.isArray(list)) setHistory(list);
    });
    return () => { active = false; };
  }, [user?.email, state.savedId]);

  const real = useMemo(() => history.filter((h) => !h.sample), [history]);
  const latest = history[0];
  const first = (user?.name || "").split(" ")[0] || "there";

  const reached = unlocked.lastIndexOf(true);
  const inProgress = !!state.fileName;
  const isCompleted = inProgress && (reached >= 6 || (step !== undefined && step >= 6) || !!state.savedId);
  const resumeStep = reached >= 0 ? reached : 0;

  // Determine active/champion model and rationale (only if an analysis has actually been trained or saved)
  const bestModelData = useMemo(() => {
    if (state.training?.best) {
      const m = state.training.models?.find((x) => x.name === state.training.best);
      return {
        name: state.training.best,
        accuracy: m?.accuracy,
        f1: m?.f1,
        cvF1: m?.cvF1,
        cvStd: m?.cvStd,
      };
    }
    const snapTraining = latest?.snapshot?.training;
    if (snapTraining?.best) {
      const m = snapTraining.models?.find((x) => x.name === snapTraining.best);
      return {
        name: snapTraining.best,
        accuracy: m?.accuracy ?? latest?.accuracy,
        f1: m?.f1,
        cvF1: m?.cvF1,
        cvStd: m?.cvStd,
      };
    }
    if (latest?.model) {
      return {
        name: latest.model,
        accuracy: latest.accuracy,
        f1: undefined,
        cvF1: undefined,
        cvStd: undefined,
      };
    }
    return null;
  }, [state.training, latest]);

  const rationaleText = useMemo(() => {
    if (!bestModelData) return null;
    const { name, accuracy, f1, cvF1, cvStd } = bestModelData;
    if (cvF1 !== undefined && cvF1 !== null) {
      const cvScore = (cvF1 * 100).toFixed(2);
      const cvDev = cvStd != null ? ` ± ${(cvStd * 100).toFixed(2)}` : "";
      const accScore = accuracy != null ? (accuracy * 100).toFixed(2) : "0.00";
      const f1Score = f1 != null ? (f1 * 100).toFixed(2) : "0.00";
      return `Selected champion: ${name}. It had the highest 5-fold cross-validated macro F1 score (${cvScore}%${cvDev}) on the training data. On the test set it scored ${accScore}% accuracy and ${f1Score}% macro F1.`;
    }
    return "Selected as the best model by the backend.";
  }, [bestModelData]);

  const counts = Object.keys(CLASSES).map((k) => ({
    label: CLASSES[k].label,
    key: k,
    count: history.filter((h) => String(h.predicted) === k).length,
  }));

  return (
    <>
      <PageTitle
        title={`Welcome, ${user?.name || first}`}
        text={`Signed in as ${user?.name || "User"} (${user?.email || ""}). Manage and monitor your injection molding quality analyses.`}
      />

      <Stats>
        <Stat
          label="Your saved analyses"
          value={history.length}
          hint={history.length === 0 ? "No records yet" : `${history.length} saved analyses`}
        />
        <Stat
          label="Active AI Model"
          value={bestModelData ? bestModelData.name : "None"}
          hint={bestModelData?.accuracy ? `${(bestModelData.accuracy * 100).toFixed(1)}% accuracy` : "Train in Step 4"}
        />
        <Stat
          label="Latest prediction"
          value={latest?.label || "None yet"}
          hint={latest ? `${(latest.confidence * 100).toFixed(0)}% confidence` : "Start a run"}
        />
        <Stat
          label="Current analysis"
          value={inProgress ? `Step ${reached + 1}/${TOTAL_STEPS}` : "Idle"}
          hint={inProgress ? (isCompleted ? `${state.fileName} (Completed)` : `${state.fileName} (Incomplete)`) : "Ready for new dataset"}
        />
      </Stats>

      {/* Model Selection Reason Banner - Only shown when an analysis has actually been performed */}
      {bestModelData && (
        <div className="mb-6 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-gradient-to-r from-blue-50/80 via-white to-blue-50/40 dark:from-blue-950/40 dark:via-slate-800 dark:to-blue-950/20 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-lg text-white shadow-md shadow-blue-500/20">
              ★
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Model Selection Rationale
                </span>
                <Badge kind="ok">Selected Champion: {bestModelData.name}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {rationaleText}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          {inProgress ? (
            isCompleted ? (
              <div className="rounded-2xl border-2 border-green-300 dark:border-green-700/60 bg-gradient-to-r from-green-50/90 via-white to-green-50/40 dark:from-green-950/40 dark:via-slate-800 dark:to-green-950/20 p-5 shadow-sm">
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-600 text-lg text-white shadow-md shadow-green-500/20">
                        ✓
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-base text-slate-900 dark:text-white">
                            Analysis completed
                          </strong>
                          <Badge kind="ok">Analysis completed</Badge>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Dataset: <b>{state.fileName}</b>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    All 9 steps are done.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button onClick={() => go(8)}>
                      Open Export report
                    </Button>
                    <Button variant="ghost" onClick={startNew}>
                      New analysis
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700/60 bg-gradient-to-r from-amber-50/90 via-white to-amber-50/40 dark:from-amber-950/40 dark:via-slate-800 dark:to-amber-950/20 p-5 shadow-sm">
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500 text-lg text-white shadow-md shadow-amber-500/20">
                        ⏳
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-base text-slate-900 dark:text-white">
                            Incomplete analysis in progress
                          </strong>
                          <Badge kind="warn">Incomplete</Badge>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Dataset: <b>{state.fileName}</b>
                        </span>
                      </div>
                    </div>
                    <span className="rounded-lg bg-amber-100/70 dark:bg-amber-900/40 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
                      Step {Math.min(reached + 1, TOTAL_STEPS)} of {TOTAL_STEPS}: {STEP_NAMES[resumeStep]}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    You have an unfinished analysis saved from your previous session. All uploaded data and preprocessing steps have been preserved. You can resume directly where you stopped or discard it to start fresh.
                  </p>

                  {/* Progress bar */}
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>Progress: {reached + 1} of {TOTAL_STEPS} steps unlocked</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {Math.round(((reached + 1) / TOTAL_STEPS) * 100)}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${((reached + 1) / TOTAL_STEPS) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button onClick={() => (resumeAnalysis ? resumeAnalysis(resumeStep) : go(resumeStep))}>
                      ▶ Resume Analysis ({STEP_NAMES[resumeStep]})
                    </Button>
                    <Button variant="ghost" onClick={startNew}>
                      New analysis
                    </Button>
                    {discardDraft && (
                      <Button variant="danger" small onClick={discardDraft}>
                        Discard Incomplete
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => setView("batch")}>
                      Batch prediction
                    </Button>
                  </div>
                </div>
              </div>
            )
          ) : (
            <Card
              title="Start a new analysis"
              subtitle="Follow the 9 steps from upload to engineering report."
            >
              <div className="flex flex-wrap gap-3">
                <Button onClick={startNew}>
                  New analysis
                </Button>
                <Button variant="ghost" onClick={() => setView("batch")}>
                  Batch prediction
                </Button>
              </div>
            </Card>
          )}

          <Card
            title="Your recent analyses"
            subtitle={`Records saved under ${user?.email || "your account"}`}
            right={
              <Button variant="ghost" small onClick={() => setView("history")}>
                View all history
              </Button>
            }
          >
            {history.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
                <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                  ⟲
                </div>
                <p className="font-medium text-slate-700 dark:text-slate-300">No previous analyses found</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  You haven't run any analyses yet. Click "New analysis" above to upload your first dataset.
                </p>
              </div>
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Dataset</Th>
                    <Th>Model</Th>
                    <Th>Predicted Quality</Th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 5).map((h) => (
                    <tr key={h.id}>
                      <Td>{new Date(h.date).toLocaleDateString()}</Td>
                      <Td>
                        <span className="font-medium">{h.fileName}</span>{" "}
                        {h.sample && <Badge kind="gray">Sample</Badge>}
                      </Td>
                      <Td>{h.model}</Td>
                      <Td>
                        <span className="font-semibold" style={{ color: CLASSES[h.predicted]?.color }}>
                          {h.label}
                        </span>{" "}
                        <span className="text-xs text-slate-400">({(h.confidence * 100).toFixed(0)}%)</span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Predictions distribution" subtitle="Across your saved analyses">
            {history.length === 0 ? (
              <div className="grid h-48 place-items-center text-xs text-slate-400">
                Chart will populate after your first analysis
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={counts}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Analyses" radius={[6, 6, 0, 0]}>
                    {counts.map((c) => (
                      <Cell key={c.key} fill={CLASSES[c.key].color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
