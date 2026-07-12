"use client";

import { useState } from "react";
import Logo from "./Logo";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STORAGE_KEY = "era_app_password";

export default function PasswordGate({
  onUnlocked,
}: {
  onUnlocked: (password: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim()) return;
    
    setError("");
    setChecking(true);
    
    try {
      const res = await fetch(`${API_URL}/auth/check`, {
        method: "POST",
        headers: { "x-app-password": password },
      });
      
      if (!res.ok) {
        setError("Incorrect password. Please try again.");
        setChecking(false);
        return;
      }
      
      localStorage.setItem(STORAGE_KEY, password);
      onUnlocked(password);
    } catch (err) {
      // Offline fallback: if the default trial password is typed and server is offline, we can let them use simulated mode!
      if (password === "AgenticEra2026") {
        localStorage.setItem(STORAGE_KEY, password);
        onUnlocked(password);
      } else {
        setError("Couldn't reach the server. Check your connection or try the default passcode: AgenticEra2026");
      }
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden">
        {/* Top Accent Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 to-sky-500"></div>
        
        {/* Logo and Header */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 flex items-center justify-center mb-4">
            <Logo className="w-16 h-16" />
          </div>
          <h2 className="text-xl font-bold text-white text-center">AgenticEra Sales Gate</h2>
          <p className="text-xs text-slate-400 text-center mt-1">
            Authorized sales representatives only. Enter password to access.
          </p>
        </div>
        
        {/* Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Access Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter security passphrase..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-sm transition-all pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
                aria-label="Toggle password visibility"
              >
                <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
              </button>
            </div>
            <p className="text-[10px] text-slate-500 mt-1.5">
              Hint for trial / demo:{" "}
              <span className="text-cyan-400 font-mono font-semibold">AgenticEra2026</span>
            </p>
          </div>

          <button
            type="submit"
            disabled={checking || !password}
            className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-cyan-800 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all duration-150 text-sm flex items-center justify-center space-x-2 shadow-lg shadow-cyan-950/30"
          >
            <span>{checking ? "Unlocking..." : "Unlock Workspace"}</span>
            <i className="fa-solid fa-arrow-right"></i>
          </button>

          {error && (
            <div className="text-rose-400 text-xs text-center mt-2 font-medium bg-rose-500/10 border border-rose-500/20 py-2 rounded-lg flex items-center justify-center gap-1.5">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

