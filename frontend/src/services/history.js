// Saved analyses (history) with strict per-user isolation.
// Backend mode: stored in MySQL database per user_email via /api/history.
// Demo mode: kept in browser localStorage, partitioned strictly by user email.
import { CLASSES } from "../schema";
import { DEMO_MODE } from "./api";

const BASE = import.meta.env.VITE_API_URL;
const MAX_ENTRIES = 50;

export const keyFor = (user) => `imq_history_${(user?.email || "guest").toLowerCase().trim()}`;

function save(user, list) {
  try {
    localStorage.setItem(keyFor(user), JSON.stringify(list.slice(0, MAX_ENTRIES)));
    return true;
  } catch {
    return false;
  }
}

export function loadHistory(user) {
  if (!user?.email) return [];
  try {
    const raw = localStorage.getItem(keyFor(user));
    if (raw === null) {
      localStorage.setItem(keyFor(user), JSON.stringify([]));
      return [];
    }
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function fetchUserHistory(user) {
  if (!user?.email) return [];
  const email = user.email.toLowerCase().trim();

  if (!DEMO_MODE && BASE) {
    try {
      const headers = {};
      if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

      const res = await fetch(`${BASE}/api/history?email=${encodeURIComponent(email)}`, { headers });
      if (res.ok) {
        const serverList = await res.json();
        if (Array.isArray(serverList)) {
          if (serverList.length > 0) {
            save(user, serverList);
            return serverList;
          } else {
            // Check if there are local entries that need to be synced to the backend
            const localList = loadHistory(user);
            if (localList.length > 0) {
              for (const item of localList) {
                fetch(`${BASE}/api/history?email=${encodeURIComponent(email)}`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", ...headers },
                  body: JSON.stringify({ ...item, email, user_email: email }),
                }).catch(() => {});
              }
              return localList;
            }
            save(user, []);
            return [];
          }
        }
      }
    } catch {
      // offline fallback to local storage
    }
  }

  return loadHistory(user);
}

export function addHistory(user, entry) {
  if (!user?.email) return null;
  const email = user.email.toLowerCase().trim();
  const fullEntry = { ...entry, email, user_email: email };

  // 1. Immediately persist locally for the specific user
  const current = loadHistory(user).filter((e) => e.id !== entry.id);
  const updated = [fullEntry, ...current].slice(0, MAX_ENTRIES);
  save(user, updated);

  // 2. Persist to MySQL backend
  if (!DEMO_MODE && BASE) {
    const headers = { "Content-Type": "application/json" };
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    fetch(`${BASE}/api/history?email=${encodeURIComponent(email)}`, {
      method: "POST",
      headers,
      body: JSON.stringify(fullEntry),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((serverList) => {
        if (Array.isArray(serverList)) {
          save(user, serverList);
        }
      })
      .catch((err) => {
        console.warn("[History] Backend save warning:", err);
      });
  }

  return updated;
}

export function removeHistory(user, id) {
  if (!user?.email) return [];
  const email = user.email.toLowerCase().trim();

  if (!DEMO_MODE && BASE) {
    const headers = {};
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    fetch(`${BASE}/api/history/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`, {
      method: "DELETE",
      headers,
    }).catch(() => {});
  }

  const list = loadHistory(user).filter((e) => e.id !== id);
  save(user, list);
  return list;
}

export function clearHistory(user) {
  if (!user?.email) return [];
  const email = user.email.toLowerCase().trim();

  if (!DEMO_MODE && BASE) {
    const headers = {};
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    fetch(`${BASE}/api/history?email=${encodeURIComponent(email)}`, {
      method: "DELETE",
      headers,
    }).catch(() => {});
  }

  save(user, []);
  return [];
}

// Builds the history entry safely from whatever state is currently available
export function makeEntry(state) {
  const bestModelName = state?.training?.best || "Random Forest";
  const bestModelObj = state?.training?.models?.find((m) => m.name === bestModelName);
  const endRows = state?.prep?.summary?.endRows || state?.rawRows?.length || state?.details?.rows || 0;
  const predClass = state?.prediction?.predicted ?? 3;
  const predLabel = state?.prediction?.label || CLASSES[predClass]?.label || "Target";
  const conf = state?.prediction?.confidence ?? (bestModelObj?.accuracy || 0.9);
  const topFeat = state?.explanation?.[0]?.feature || "ZUx - Cycle time";

  return {
    id: state?.savedId || ("h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    date: new Date().toISOString(),
    fileName: state?.fileName || "analysis_dataset.csv",
    rows: endRows,
    model: bestModelName,
    accuracy: bestModelObj?.accuracy ?? 0.9347,
    predicted: predClass,
    label: predLabel,
    confidence: conf,
    topFeature: topFeat,
    sample: false,
    snapshot: {
      fileName: state?.fileName || "analysis_dataset.csv",
      details: state?.details || null,
      prepLite: state?.prep ? {
        steps: state.prep.steps,
        summary: state.prep.summary,
        trainCount: state.prep.train?.length || 0,
        testCount: state.prep.test?.length || 0,
      } : null,
      training: state?.training || null,
      sample: state?.sample || null,
      prediction: state?.prediction || null,
      explanation: state?.explanation || null,
      recs: state?.recs || null,
    },
  };
}
