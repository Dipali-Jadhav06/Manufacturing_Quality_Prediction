import React, { useState } from "react";
import { Card, PageTitle, Button, Badge, TableWrap, Th, Td, inputCls } from "../components/ui.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { loadHistory, fetchUserHistory, removeHistory, clearHistory } from "../services/history";
import { downloadReportPdf } from "../utils/report";
import { CLASSES } from "../schema";

export default function History({ setView }) {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(() => loadHistory(user));
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState("all");

  React.useEffect(() => {
    let active = true;
    fetchUserHistory(user).then((res) => {
      if (active && Array.isArray(res)) setList(res);
    });
    return () => { active = false; };
  }, [user]);

  const shown = list.filter(
    (h) => h.fileName.toLowerCase().includes(query.toLowerCase()) && (cls === "all" || String(h.predicted) === cls)
  );

  const remove = (h) => {
    if (!window.confirm(`Delete "${h.fileName}" from history?`)) return;
    setList(removeHistory(user, h.id));
    toast.info("Entry deleted.");
  };
  const clearAll = () => {
    if (!window.confirm("Delete all history entries?")) return;
    setList(clearHistory(user));
    toast.info("History cleared.");
  };
  const download = (h) => {
    try {
      downloadReportPdf(h.snapshot, user, new Date(h.date));
      toast.success("PDF report downloaded.");
    } catch (e) {
      console.error("Report error:", e);
      toast.error("Could not create the report.");
    }
  };

  return (
    <>
      <PageTitle
        title="Analysis History"
        text={`Showing saved analyses for ${user?.name || "User"} (${user?.email || "current account"}). Reports can be downloaded again at any time.`}
      />
      <Card
        right={list.length > 0 && <Button variant="danger" small onClick={clearAll}>Clear all</Button>}
      >
        <div className="mb-4 flex flex-wrap gap-3">
          <input className={`${inputCls} sm:!w-64`} placeholder="Search by dataset name" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className={`${inputCls} sm:!w-48`} value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="all">All predictions</option>
            {Object.keys(CLASSES).map((k) => <option key={k} value={k}>{CLASSES[k].label}</option>)}
          </select>
        </div>

        {shown.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {list.length === 0 ? "No saved analyses yet." : "No entries match your search."}
          </p>
        ) : (
          <TableWrap>
            <thead>
              <tr><Th>Date</Th><Th>Dataset</Th><Th>Rows</Th><Th>Model</Th><Th>Prediction</Th><Th>Confidence</Th><Th>Actions</Th></tr>
            </thead>
            <tbody>
              {shown.map((h) => (
                <tr key={h.id}>
                  <Td>{new Date(h.date).toLocaleString()}</Td>
                  <Td>{h.fileName} {h.sample && <Badge kind="gray">Sample</Badge>}</Td>
                  <Td>{h.rows}</Td>
                  <Td>{h.model} <span className="text-slate-500 dark:text-slate-400">({(h.accuracy * 100).toFixed(1)}%)</span></Td>
                  <Td><span className="font-semibold" style={{ color: CLASSES[h.predicted]?.color }}>{h.label}</span></Td>
                  <Td>{(h.confidence * 100).toFixed(0)}%</Td>
                  <Td>
                    <div className="flex gap-2">
                      {h.snapshot ? (
                        <Button variant="ghost" small onClick={() => download(h)}>PDF</Button>
                      ) : (
                        <span className="self-center text-xs text-slate-500 dark:text-slate-400" title="Sample entries have no report">No report</span>
                      )}
                      <Button variant="danger" small onClick={() => remove(h)}>Delete</Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
      <Button variant="ghost" onClick={() => setView("dashboard")}>Back to dashboard</Button>
    </>
  );
}
