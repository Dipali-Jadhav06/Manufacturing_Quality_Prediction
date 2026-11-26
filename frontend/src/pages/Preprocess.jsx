import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Card, Stat, Stats, Badge, PageTitle, NavButtons, Guard, SkeletonCard, Help } from "../components/ui.jsx";
import { GLOSSARY } from "../glossary";
import { runPreprocessing } from "../utils/preprocess";
import { fmt } from "../utils/stats";

const helpFor = { "Outliers (IQR method)": GLOSSARY.outliers, "Train-test split": GLOSSARY.split, "Feature scaling": GLOSSARY.scaling };
const kindOf = { ok: "ok", fixed: "info", warn: "warn" };
const labelOf = { ok: "Passed", fixed: "Fixed", warn: "Check" };

export default function Preprocess({ state, update, go, step }) {
  const [busy, setBusy] = useState(false);
  const p = state.prep;

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      const prep = runPreprocessing(state.rawRows);
      update({ prep, training: null, sample: null, prediction: null, explanation: null, recs: null, savedId: null });
      setBusy(false);
    }, 400);
  };

  useEffect(() => {
    if (state.details && !state.prep) run();
    // eslint-disable-next-line
  }, []);

  return (
    <>
      <PageTitle
        step={step}
        title="Data preprocessing"
        text="The same steps as in our research notebook: missing values, duplicates, outliers, class balance, train-test split and scaling."
      />
      <Guard ok={!!state.details} message="Please upload a valid dataset first." goTo={() => go(0)}>
        {busy && (
          <>
            <SkeletonCard lines={3} />
            <SkeletonCard lines={5} />
          </>
        )}
        {p && !busy && (
          <>
            <Stats>
              <Stat label="Rows before" value={p.summary.startRows} />
              <Stat label="Rows after cleaning" value={p.summary.endRows} />
              <Stat label="Training rows" value={p.train.length} hint="80%" />
              <Stat label="Testing rows" value={p.test.length} hint="20%" />
            </Stats>

            <Card title="Steps performed">
              <ol className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {p.steps.map((s) => (
                  <li key={s.title} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <strong>{s.title}</strong>{helpFor[s.title] && <Help text={helpFor[s.title]} />}
                      <Badge kind={kindOf[s.status]}>{labelOf[s.status]}</Badge>
                      {s.metric && (
                        <span className="rounded-full bg-slate-100 dark:bg-slate-700/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {s.metric}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{s.detail}</p>
                  </li>
                ))}
              </ol>
            </Card>

            <Card title="Outliers per feature" subtitle="IQR method (kept in the data)">
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={p.outliers} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="feature" width={150} tick={{ fontSize: 11 }}
                         tickFormatter={(v) => (v.length > 22 ? v.slice(0, 22) + "…" : v)} />
                  <Tooltip formatter={(v, n, x) => [`${v} rows (${fmt(x.payload.percent, 1)}%)`, "Outliers"]} />
                  <Bar dataKey="count" fill="#2563eb" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </>
        )}
      </Guard>
      <NavButtons onBack={() => go(1)} onNext={() => go(3)} nextDisabled={!p} nextLabel="Continue to model training" />
    </>
  );
}
