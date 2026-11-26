// Login & Registration service.
// Backend mode: calls /api/auth/login and /api/auth/register (MySQL backed).
// Demo mode fallback: checks demo accounts and local registered accounts.
import { DEMO_MODE } from "./api";

export const DUMMY_USERS = [
  { name: "Admin User", email: "admin@demo.com", password: "Admin@123", role: "Admin" },
  { name: "Process Engineer", email: "engineer@demo.com", password: "Engineer@123", role: "Process Engineer" },
  { name: "Research Student", email: "student@demo.com", password: "Student@123", role: "Researcher" },
];

export const SESSION_MINUTES = Number(import.meta.env.VITE_SESSION_MINUTES) || 120;

const KEY = "imq_user";
const REGISTERED_KEY = "imq_registered_users";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getLocalRegistered() {
  try {
    const raw = localStorage.getItem(REGISTERED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function register({ name, email, password, confirmPassword }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const cleanRole = "User";

  if (!DEMO_MODE) {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        password,
        confirmPassword,
        role: cleanRole,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Failed to register account.");
    return { success: true, message: data.message || "Account created successfully." };
  }

  // Demo fallback
  await sleep(400);
  const localList = getLocalRegistered();
  const exists = [...DUMMY_USERS, ...localList].some((u) => u.email.toLowerCase() === cleanEmail);
  if (exists) throw new Error("An account with this email already exists. Please log in.");

  const newUser = { name: cleanName, email: cleanEmail, password, role: cleanRole };
  localList.push(newUser);
  try {
    localStorage.setItem(REGISTERED_KEY, JSON.stringify(localList));
  } catch { /* ignore */ }

  return { success: true, message: "Account created successfully." };
}

export async function login(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  if (!DEMO_MODE) {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Invalid email or password.");
    }
    const data = await res.json();
    return { ...data.user, token: data.token };
  }

  await sleep(400);
  const allUsers = [...DUMMY_USERS, ...getLocalRegistered()];
  const u = allUsers.find(
    (x) => x.email.toLowerCase() === cleanEmail && x.password === password
  );
  if (!u) throw new Error("Invalid email or password.");
  return { name: u.name, email: u.email, role: u.role };
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && (!s.expiresAt || Date.now() >= s.expiresAt)) {
      localStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function saveSession(user) {
  try { localStorage.setItem(KEY, JSON.stringify(user)); } catch { /* ignore */ }
}

export function clearSession() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
