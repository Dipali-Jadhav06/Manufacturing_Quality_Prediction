// Service for saving and restoring in-progress (incomplete) analyses.
// Persists immediately to localStorage per-user and syncs to MySQL via /api/history/draft.
import { DEMO_MODE } from "./api";

const BASE = import.meta.env.VITE_API_URL;
const KEY_PREFIX = "imq_draft_";

export const draftKey = (user) => `${KEY_PREFIX}${(user?.email || "guest").toLowerCase().trim()}`;

export function getLocalDraft(user) {
  if (!user?.email) return null;
  try {
    const raw = localStorage.getItem(draftKey(user));
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !data.state || !data.state.fileName) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveLocalDraft(user, draftData) {
  if (!user?.email || !draftData?.state?.fileName) return false;
  try {
    const payload = {
      fileName: draftData.state.fileName,
      step: draftData.step ?? 0,
      updatedAt: draftData.updatedAt || new Date().toISOString(),
      state: draftData.state,
    };
    localStorage.setItem(draftKey(user), JSON.stringify(payload));
    return true;
  } catch (err) {
    console.warn("[Draft] localStorage save failed:", err);
    return false;
  }
}

export function clearLocalDraft(user) {
  if (!user?.email) return;
  try {
    localStorage.removeItem(draftKey(user));
  } catch {
    /* ignore */
  }
}

// Full save: persists to localStorage and asynchronously syncs to backend MySQL
export function persistDraft(user, state, step) {
  if (!user?.email || !state?.fileName) return;

  const draftData = {
    fileName: state.fileName,
    step: step ?? 0,
    updatedAt: new Date().toISOString(),
    state,
  };

  // 1. Immediately persist to localStorage for instant recovery across reloads/reboots
  saveLocalDraft(user, draftData);

  // 2. Sync to MySQL backend in the background
  if (!DEMO_MODE && BASE) {
    const email = user.email.toLowerCase().trim();
    const headers = { "Content-Type": "application/json" };
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    fetch(`${BASE}/api/history/draft?email=${encodeURIComponent(email)}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        fileName: state.fileName,
        step: step ?? 0,
        state,
      }),
    }).catch((err) => {
      console.warn("[Draft] Backend sync warning:", err);
    });
  }
}

// Loads draft from localStorage or backend MySQL
export async function loadUserDraft(user) {
  if (!user?.email) return null;
  const local = getLocalDraft(user);

  if (!DEMO_MODE && BASE) {
    try {
      const email = user.email.toLowerCase().trim();
      const headers = {};
      if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

      const res = await fetch(`${BASE}/api/history/draft?email=${encodeURIComponent(email)}`, { headers });
      if (res.ok) {
        const serverDraft = await res.json();
        if (serverDraft && serverDraft.state && serverDraft.fileName) {
          saveLocalDraft(user, serverDraft);
          return serverDraft;
        }
      }
    } catch {
      // offline fallback to local
    }
  }

  return local;
}

// Clears draft from both localStorage and MySQL backend
export function deleteUserDraft(user) {
  if (!user?.email) return;
  clearLocalDraft(user);

  if (!DEMO_MODE && BASE) {
    const email = user.email.toLowerCase().trim();
    const headers = {};
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    fetch(`${BASE}/api/history/draft?email=${encodeURIComponent(email)}`, {
      method: "DELETE",
      headers,
    }).catch(() => {});
  }
}
