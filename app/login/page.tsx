"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock, Mail, User } from "lucide-react";
import GexzoraBrand from "@/components/GexzoraBrand";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("alex.trader@desk.io");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("password123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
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
            Sign in to access your plan tier, saved Discord/Telegram alerts, and active devices.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/50 p-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-2 font-bold ${
              mode === "login"
                ? "bg-[#1d9bf0]/20 text-sky-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            SIGN IN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setEmail("");
              setPassword("");
              setError(null);
            }}
            className={`rounded-lg py-2 font-bold ${
              mode === "register"
                ? "bg-[#1d9bf0]/20 text-sky-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            CREATE ACCOUNT
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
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
            </div>
          )}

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
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-9 pr-3 font-mono text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
              />
            </div>
          </div>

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
            <span>{loading ? "AUTHENTICATING..." : mode === "login" ? "SIGN IN TO TERMINAL" : "CREATE FREE ACCOUNT"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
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

        <div className="mt-5 flex justify-between font-mono text-[11px] text-slate-500">
          <Link href="/" className="hover:text-white">
            â† Home
          </Link>
          <Link href="/classic" className="hover:text-sky-300">
            Continue to Terminal â†’
          </Link>
        </div>
      </div>
    </div>
  );
}
