import React, { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { Button, inputCls } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";

export default function Login() {
  const { login, register } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("login"); // "login" | "register"
  
  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Register fields (name, email, password, confirm password - role removed)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    const cleanEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return setError("Please enter a valid email address.");
    if (!password) return setError("Please enter your password.");
    setBusy(true);
    try {
      const u = await login(cleanEmail, password);
      toast.success(`Welcome, ${u.name}!`);
    } catch (err) {
      setError(err.message || "Login failed.");
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim();

    if (!cleanName) return setError("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return setError("Please enter a valid email address.");
    if (!regPassword) return setError("Please create a password.");
    if (regPassword.length < 6) return setError("Password must be at least 6 characters.");
    if (regPassword !== regConfirmPassword) return setError("Passwords do not match. Please re-enter.");

    setBusy(true);
    try {
      await register({
        name: cleanName,
        email: cleanEmail,
        password: regPassword,
        confirmPassword: regConfirmPassword,
      });
      toast.success("Account created successfully! Please sign in.");
      // Redirect directly to login tab
      setTab("login");
      setEmail(cleanEmail);
      setPassword("");
      setRegPassword("");
      setRegConfirmPassword("");
      setSuccessMsg("Account created successfully! Please enter your password to sign in.");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative grid min-h-screen place-items-center bg-slate-900 px-4 py-10">
      <ThemeToggle className="absolute right-4 top-4" />
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-500/30">
            IM
          </div>
          <div className="leading-tight text-white">
            <strong className="block text-lg">Quality Predictor</strong>
            <span className="text-xs text-slate-400">Plastic injection molding</span>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200/50 dark:border-slate-700/60">
          {/* Tab switcher */}
          <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => { setTab("login"); setError(""); setSuccessMsg(""); }}
              className={`py-3.5 text-center text-sm font-semibold transition ${
                tab === "login"
                  ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setTab("register"); setError(""); setSuccessMsg(""); }}
              className={`py-3.5 text-center text-sm font-semibold transition ${
                tab === "register"
                  ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              New Registration
            </button>
          </div>

          <div className="p-7">
            {successMsg && (
              <div className="mb-4 rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40 px-4 py-2.5 text-sm text-green-800 dark:text-green-300">
                {successMsg}
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-800 dark:text-red-300">
                {error}
              </div>
            )}

            {tab === "login" ? (
              <form onSubmit={handleLogin}>
                <h1 className="text-xl font-bold">Sign In</h1>
                <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">
                  Access your personal dashboard and records.
                </p>

                <label className="mb-4 flex flex-col gap-1 text-sm">
                  <span className="font-medium">Email</span>
                  <input
                    className={inputCls}
                    type="email"
                    autoComplete="username"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                <label className="mb-5 flex flex-col gap-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Password</span>
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {show ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    className={inputCls}
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>

                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Signing in..." : "Sign In"}
                </Button>

                <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => { setTab("register"); setError(""); setSuccessMsg(""); }}
                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Register here
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegister}>
                <h1 className="text-xl font-bold">Create Account</h1>
                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                  Register once to save and access your analysis history.
                </p>

                <label className="mb-3 flex flex-col gap-1 text-sm">
                  <span className="font-medium">Full Name</span>
                  <input
                    className={inputCls}
                    type="text"
                    placeholder="Your name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                  />
                </label>

                <label className="mb-3 flex flex-col gap-1 text-sm">
                  <span className="font-medium">Email Address</span>
                  <input
                    className={inputCls}
                    type="email"
                    placeholder="you@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                  />
                </label>

                <label className="mb-3 flex flex-col gap-1 text-sm">
                  <span className="font-medium">Password</span>
                  <input
                    className={inputCls}
                    type={show ? "text" : "password"}
                    placeholder="Minimum 6 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </label>

                <label className="mb-5 flex flex-col gap-1 text-sm">
                  <span className="font-medium">Confirm Password</span>
                  <input
                    className={inputCls}
                    type={show ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                  />
                </label>

                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Creating account..." : "Register"}
                </Button>

                <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => { setTab("login"); setError(""); setSuccessMsg(""); }}
                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Sign in here
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
