"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import GexzoraBrand from "@/components/GexzoraBrand";

interface MeUser {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  planId: string;
  status: string;
  activeSessions: number;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentUser, setCurrentUser] = useState<MeUser | null>(null);
  const [currentPlanName, setCurrentPlanName] = useState<string>("Free");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (!code) return;
    const msgs: Record<string, string> = {
      oauth_denied: "Google sign-in was cancelled.",
      oauth_failed: "Google sign-in failed. Please try again.",
      oauth_not_configured: "Google sign-in is not set up yet.",
      oauth_suspended: "This account is suspended.",
      oauth_provider: "Unknown sign-in provider.",
    };
    setError(msgs[code] || "Sign-in failed. Please try again.");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        if (d.authenticated && d.user) {
          setCurrentUser(d.user);
          setCurrentPlanName(d.plan?.name || d.user.planId || "Free");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setEmail("");
      setPassword("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }
      router.push("/classic");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#030407] p-4 text-[#dce3ee]">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#070a10] p-7 shadow-2xl">
        <div className="mb-6 flex flex-col items-center border-b border-white/10 pb-5 text-center">
          <Link href="/">
            <GexzoraBrand subtitle="TRADER ACCOUNT" />
          </Link>
          <p className="mt-3 text-xs text-slate-400">
            Sign in or create a free account to manage your plan, saved alerts, and active sessions.
          </p>
        </div>

        {checkingAuth ? (
          <div className="py-10 text-center font-mono text-xs text-slate-400">
            Checking session…
          </div>
        ) : currentUser ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Signed In
                </span>
                <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                  {currentPlanName}
                </span>
              </div>
              <div className="mt-2 font-sans text-sm font-bold text-white">
                {currentUser.name}
              </div>
              <div className="font-mono text-xs text-slate-400">
                {currentUser.email}
              </div>
            </div>

            <Link
              href="/classic"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_25px_rgba(29,155,240,0.3)] hover:brightness-110"
            >
              <span>OPEN Z-GAMMA TERMINAL</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <Link
                href="/billing"
                className="rounded-xl border border-white/15 bg-white/[0.04] py-2 text-center text-slate-200 hover:bg-white/[0.08]"
              >
                Manage Plan
              </Link>
              <button
                type="button"
                disabled={loading}
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 py-2 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Toggle */}
            <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/50 p-1 font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setConfirmPassword("");
                }}
                className={`relative rounded-lg py-2 font-bold transition-colors ${
                  mode === "login"
                    ? "text-sky-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {mode === "login" && (
                  <motion.span
                    layoutId="login-mode-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#1d9bf0]/20"
                  />
                )}
                <span className="relative z-10">SIGN IN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setName("");
                  setEmail("");
                  setPassword("");
                  setConfirmPassword("");
                  setError(null);
                }}
                className={`relative rounded-lg py-2 font-bold transition-colors ${
                  mode === "register"
                    ? "text-sky-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {mode === "register" && (
                  <motion.span
                    layoutId="login-mode-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#1d9bf0]/20"
                  />
                )}
                <span className="relative z-10">CREATE ACCOUNT</span>
              </button>
            </div>

            <motion.a
              href="/api/auth/oauth/google"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.05] py-2.5 font-mono text-xs font-bold text-white transition-colors hover:bg-white/[0.1]"
            >
              <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/>
                <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/>
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
              </svg>
              CONTINUE WITH GOOGLE
            </motion.a>
            <div className="mb-4 flex items-center gap-3 font-mono text-[10px] text-slate-500">
              <span className="h-px flex-1 bg-white/10" />
              OR
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence initial={false}>
                {mode === "register" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Mercer"
                        className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-9 pr-3 text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trader@desk.io"
                    className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-9 pr-3 font-mono text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                  Password {mode === "register" ? "(min 6 chars)" : ""}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "register" ? 6 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-9 pr-9 font-mono text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === "register" && (
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-9 pr-3 font-mono text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_25px_rgba(29,155,240,0.3)] hover:brightness-110 disabled:opacity-50"
              >
                <span>
                  {loading
                    ? "AUTHENTICATING..."
                    : mode === "login"
                    ? "SIGN IN TO TERMINAL"
                    : "CREATE FREE ACCOUNT"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              {mode === "register" && (
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-slate-400">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Includes instant Demo terminal access. Upgrade anytime.</span>
                </div>
              )}
            </form>

            {/* Quick Demo Tier Accounts for Testing Plan Gating */}
            {mode === "login" && (
              <div className="mt-6 rounded-xl border border-white/[0.08] bg-black/40 p-3.5">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-sky-300">
                  <KeyRound className="h-3 w-3" />
                  Quick Test Accounts (Password: password123)
                </div>
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("demo.viewer@gmail.com");
                      setPassword("password123");
                    }}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-slate-300 hover:bg-white/[0.08]"
                  >
                    Free Tier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("priya.options@quant.co");
                      setPassword("password123");
                    }}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-slate-300 hover:bg-white/[0.08]"
                  >
                    Core Tier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("alex.trader@desk.io");
                      setPassword("password123");
                    }}
                    className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2 py-1.5 text-sky-300 hover:bg-sky-500/20"
                  >
                    Pro Tier
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-5 flex justify-between font-mono text-[11px] text-slate-500">
          <Link href="/" className="hover:text-white">
            ← Home
          </Link>
          <Link href="/classic" className="hover:text-sky-300">
            Continue to Terminal →
          </Link>
        </div>
      </div>
    </div>
  );
}
