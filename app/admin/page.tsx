"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  KeyRound,
  LifeBuoy,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import type {
  AdminConfig,
  AuditLogEntry,
  DataSourceMode,
  FeatureFlags,
  ManagedUser,
  TickerConfig,
  UpstreamHealth,
} from "@/lib/types";
import GexzoraBrand from "@/components/GexzoraBrand";

type AdminTab = "api" | "tickers" | "features" | "users" | "logs";

export default function AdminDashboardPage() {
  const [secret, setSecret] = useState("admin@123");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("api");
  const [config, setConfig] = useState<(AdminConfig & { hasApiKey?: boolean }) | null>(
    null
  );
  const [health, setHealth] = useState<UpstreamHealth | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [testResult, setTestResult] = useState<{
    authEndpointOk: boolean;
    latencyMs: number;
    error: string | null;
    sampleData?: Record<string, unknown> | null;
  } | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  const [supabaseStatus, setSupabaseStatus] = useState<{
    configured: boolean;
    url: string;
    authConnected: boolean;
    authUsersCount: number | null;
    tablesReady: boolean;
    presentTables: string[];
    missingTables: string[];
    storageBackend: string;
    authBackend: string;
  } | null>(null);
  const [schemaSql, setSchemaSql] = useState("");
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [showSqlPreview, setShowSqlPreview] = useState(false);

  // Add ticker form
  const [newTickerSymbol, setNewTickerSymbol] = useState("");
  const [newTickerName, setNewTickerName] = useState("");
  const [newTickerCategory, setNewTickerCategory] =
    useState<TickerConfig["category"]>("ETFs");
  const [newTickerFutures, setNewTickerFutures] = useState("");

  // User search & add form
  const [userSearch, setUserSearch] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"USER" | "ADMIN">("USER");
  const [newUserPlan, setNewUserPlan] = useState("core");

  // Log search
  const [logSearch, setLogSearch] = useState("");

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  };

  const loadAll = useCallback(async (adminPass: string) => {
    try {
      const headers = { "x-admin-secret": adminPass };
      const [cfgRes, usrRes, logRes, sbRes] = await Promise.all([
        fetch("/api/admin/config", { headers, cache: "no-store" }),
        fetch("/api/admin/users", { headers, cache: "no-store" }),
        fetch("/api/admin/logs", { headers, cache: "no-store" }),
        fetch("/api/admin/supabase", { headers, cache: "no-store" }),
      ]);

      if (cfgRes.status === 401) {
        setAuthed(false);
        setAuthError("Invalid admin passcode.");
        return;
      }

      const cfgData = await cfgRes.json();
      const usrData = await usrRes.json();
      const logData = await logRes.json();
      const sbData = sbRes.ok ? await sbRes.json() : null;

      setConfig(cfgData.config);
      setHealth(cfgData.health);
      setApiKeyInput(cfgData.config.gexbotApiKey || "");
      setUsers(usrData.users || []);
      setLogs(logData.logs || []);
      if (sbData) {
        setSupabaseStatus(sbData.status);
        if (sbData.schemaSql) setSchemaSql(sbData.schemaSql);
      }
      setAuthed(true);
      setAuthError(null);
      sessionStorage.setItem("gex_admin_secret", adminPass);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Connection error");
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("gex_admin_secret") || "admin@123";
    setSecret(saved);
    loadAll(saved);
  }, [loadAll]);

  const patchConfig = async (
    patch: Record<string, unknown>,
    message = "Configuration updated"
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Update failed");
        return;
      }
      setConfig(data.config);
      setHealth(data.health);
      setApiKeyInput(data.config.gexbotApiKey || "");
      showToast("ok", message);
      loadAll(secret);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleTestKey = async () => {
    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify({
          apiKey: apiKeyInput,
          baseUrl: config?.gexbotBaseUrl,
        }),
      });
      const data = await res.json();
      setTestResult(data);
      loadAll(secret);
    } catch (err) {
      setTestResult({
        authEndpointOk: false,
        latencyMs: 0,
        error: err instanceof Error ? err.message : "Test request failed",
      });
    } finally {
      setTestingKey(false);
    }
  };

  const handleFlushCache = async () => {
    await fetch("/api/admin/logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({ action: "CLEAR_CACHE" }),
    });
    showToast("ok", "Upstream cache flushed");
    loadAll(secret);
  };

  const handleSyncSupabase = async () => {
    setSyncingSupabase(true);
    try {
      const res = await fetch("/api/admin/supabase", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      const data = await res.json();
      setSupabaseStatus(data.status);
      if (data.ok) {
        showToast("ok", "Supabase Postgres connected & local data synced!");
        loadAll(secret);
      } else {
        showToast("err", data.error || "Run supabase/schema.sql first");
      }
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncingSupabase(false);
    }
  };

  const handleCopySql = async () => {
    if (!schemaSql) return;
    await navigator.clipboard.writeText(schemaSql);
    showToast("ok", "Copied supabase/schema.sql to clipboard");
  };

  const handleAddTicker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !newTickerSymbol.trim()) return;
    const sym = newTickerSymbol.trim().toUpperCase();
    if (config.tickers.some((t) => t.symbol === sym)) {
      showToast("err", `${sym} already exists`);
      return;
    }
    const nextTickers: TickerConfig[] = [
      ...config.tickers,
      {
        symbol: sym,
        name: newTickerName.trim() || sym,
        category: newTickerCategory,
        enabled: true,
        featured: false,
        futuresPair: newTickerFutures.trim().toUpperCase() || undefined,
        defaultStrikeRangePct: 4.0,
      },
    ];
    patchConfig({ tickers: nextTickers }, `Added ${sym}`);
    setNewTickerSymbol("");
    setNewTickerName("");
    setNewTickerFutures("");
  };

  const handleRemoveTicker = (sym: string) => {
    if (!config) return;
    if (config.tickers.length <= 1) {
      showToast("err", "At least one ticker must remain active");
      return;
    }
    const nextTickers = config.tickers.filter((t) => t.symbol !== sym);
    patchConfig({ tickers: nextTickers }, `Removed ${sym}`);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail.trim()) return;
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({
        email: newUserEmail,
        name: newUserName,
        password: newUserPassword.trim() || undefined,
        role: newUserRole,
        planId: newUserPlan,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setUsers(data.users);
      setNewUserEmail("");
      setNewUserName("");
      setNewUserPassword("");
      setNewUserRole("USER");
      showToast("ok", "User provisioned");
    } else {
      showToast("err", data.error || "Failed to provision user");
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: {
      planId?: string;
      status?: "ACTIVE" | "SUSPENDED";
      role?: "USER" | "ADMIN";
      kickSessions?: boolean;
    }
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      showToast("ok", "User updated");
    }
  };

  const handleDeleteUser = async (id: string, email: string) => {
    if (!window.confirm(`Delete ${email}? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-admin-secret": secret },
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      showToast("ok", `Removed ${email}`);
    } else {
      showToast("err", "Failed to delete user");
    }
  };

  const exportAuditLogs = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gexzora-audit-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.planId.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q)
    );
  }, [logs, logSearch]);

  if (!authed || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030407] p-4">
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#080a10] p-6 shadow-2xl backdrop-blur-xl">
          <div className="mb-5 flex flex-col items-center border-b border-white/10 pb-4 text-center">
            <img
              src="/gexzora-logo.jpg"
              alt="GEXZORA"
              className="h-24 w-auto object-contain"
            />
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-sky-400">
              Operations Control Auth
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadAll(secret);
            }}
            className="space-y-3"
          >
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Passcode (default: admin@123)"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white focus:border-[#1d9bf0] focus:outline-none"
            />
            {authError && (
              <p className="font-mono text-[11px] text-rose-400">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_20px_rgba(29,155,240,0.3)] hover:brightness-110"
            >
              UNLOCK OPS CONSOLE
            </button>
          </form>
          <p className="mt-3 text-center font-mono text-[10px] text-slate-500">
            Default dev secret: <span className="text-slate-300">admin@123</span>
          </p>
        </div>
      </div>
    );
  }

  const featureItems: { key: keyof FeatureFlags; label: string; desc: string }[] = [
    { key: "classicGex", label: "Z-Gamma Tab", desc: "Daily OI & Volume GEX boundaries" },
    { key: "stateGex", label: "D-Pulse Tab", desc: "Classified buyer vs. seller Greeks" },
    { key: "dex", label: "Delta Exposure (DEX)", desc: "Directional hedging exposure" },
    { key: "vanna", label: "Vanna Exposure", desc: "IV sensitivity exposure" },
    { key: "charm", label: "Charm Exposure", desc: "0DTE time-decay drift" },
    { key: "maxChange", label: "Velocity-X Hotspots", desc: "1m–30m Max GEX shifts" },
    { key: "intradayFlow", label: "Intraday TIDE Flow", desc: "Cumulative Net GEX timeline" },
    { key: "futuresConversion", label: "ES / NQ Futures Basis", desc: "SPX→ES & NDX→NQ mapping" },
    { key: "aiSummary", label: "Market Readout Brief", desc: "Plain-English regime summary" },
    { key: "alerts", label: "Level Proximity Alerts", desc: "In-session price alert rules" },
    { key: "nt8Indicator", label: "NinjaTrader 8 Add-On", desc: "NT8 desktop indicator status" },
    { key: "atasIndicator", label: "ATAS Orderflow Add-On", desc: "ATAS indicator status" },
    { key: "orderflowSuite", label: "Orderflow Suite (NT8/ATAS)", desc: "Footprint, Big Trades, Profiles & DOM" },
  ];

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "api", label: "API & Feed Engine", icon: KeyRound },
    { id: "tickers", label: "Ticker Registry", icon: Activity },
    { id: "features", label: "Flags, NT8 & Banner", icon: Sliders },
    { id: "users", label: "Plans & Users", icon: Users },
    { id: "logs", label: "Audit Trail", icon: Database },
  ];

  const enabledTickerCount = config.tickers.filter((t) => t.enabled).length;
  const activeUserCount = users.filter((u) => u.status === "ACTIVE").length;

  return (
    <div className="flex min-h-screen flex-col bg-[#030407] text-[#dce3ee]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#05070c]/90 px-4 py-2.5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GexzoraBrand subtitle="OPS CONTROL CENTER" />
            <div className="h-5 w-px bg-white/10" />
            <Link
              href="/"
              className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:bg-white/[0.08] hover:text-white"
            >
              HOME
            </Link>
            <Link
              href="/indicators"
              className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:bg-white/[0.08] hover:text-white"
            >
              NT8 & ATAS
            </Link>
            <Link
              href="/classic"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-[#1d9bf0]/15 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300 hover:bg-[#1d9bf0]/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              TERMINAL
            </Link>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                health?.lastModeUsed === "LIVE_GEXBOT"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-300"
              }`}
            >
              FEED:{" "}
              {health?.lastModeUsed === "LIVE_GEXBOT"
                ? "LIVE FEED"
                : "DEMO ENGINE"}
            </span>
            <button
              onClick={handleFlushCache}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-slate-300 hover:bg-white/[0.08]"
            >
              <RefreshCw className="h-3 w-3" />
              FLUSH CACHE
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("gex_admin_secret");
                setAuthed(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-slate-300 hover:bg-white/[0.08]"
            >
              LOCK
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b0f18] px-4 py-2.5 font-mono text-xs shadow-2xl">
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 md:flex-row">
        {/* Left Sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#06080e] p-2 md:w-60">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left font-mono text-xs transition ${
                    active
                      ? "border border-sky-500/40 bg-[#1d9bf0]/15 font-bold text-white"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-sky-400" />
                  {item.label}
                </button>
              );
            })}
            <Link
              href="/admin/support"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left font-mono text-xs text-slate-400 transition hover:bg-white/[0.04] hover:text-slate-200"
            >
              <LifeBuoy className="h-3.5 w-3.5 text-sky-400" />
              SUPPORT TICKETS
            </Link>
          </nav>

          <div className="mt-4 hidden space-y-1.5 rounded-xl border border-white/[0.06] bg-black/40 p-3 font-mono text-[10px] text-slate-400 md:block">
            <div className="flex justify-between">
              <span>MODE</span>
              <span className="font-bold text-white">{config.dataMode}</span>
            </div>
            <div className="flex justify-between">
              <span>API KEY</span>
              <span
                className={
                  config.hasApiKey ? "text-emerald-400" : "text-amber-300"
                }
              >
                {config.hasApiKey ? "CONFIGURED" : "DEMO ONLY"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>AUTH</span>
              <span
                className={
                  supabaseStatus?.authConnected
                    ? "text-emerald-400"
                    : "text-slate-300"
                }
              >
                {supabaseStatus?.authConnected ? "SUPABASE JWKS" : "LOCAL HMAC"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>STORAGE</span>
              <span
                className={
                  supabaseStatus?.tablesReady
                    ? "text-emerald-400"
                    : "text-amber-300"
                }
              >
                {supabaseStatus?.tablesReady ? "SUPABASE DB" : "LOCAL JSON"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>MAINTENANCE</span>
              <span
                className={
                  config.maintenanceMode ? "text-rose-400" : "text-emerald-400"
                }
              >
                {config.maintenanceMode ? "LOCKED" : "ONLINE"}
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 space-y-5">
          {/* Quick Ops KPI Strip */}
          <div className="grid grid-cols-2 gap-3 font-mono sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-3.5">
              <div className="text-[10px] text-slate-500">ACTIVE MODE</div>
              <div className="mt-1 text-base font-bold text-sky-300">
                {config.dataMode}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-3.5">
              <div className="text-[10px] text-slate-500">TICKERS LIVE</div>
              <div className="mt-1 text-base font-bold text-white">
                {enabledTickerCount} / {config.tickers.length}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-3.5">
              <div className="text-[10px] text-slate-500">ACTIVE USERS</div>
              <div className="mt-1 text-base font-bold text-emerald-400">
                {activeUserCount} / {users.length}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-3.5">
              <div className="text-[10px] text-slate-500">CACHE EFFICIENCY</div>
              <div className="mt-1 text-base font-bold text-amber-300">
                {health?.totalCacheHits ?? 0} Hits
              </div>
            </div>
          </div>

          {/* TAB 1: API & FEED ENGINE */}
          {activeTab === "api" && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <section className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#070a10] p-5 xl:col-span-7">
                <div className="border-b border-white/[0.07] pb-3">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                    Market Data Feed Credentials & Routing
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    In <strong>AUTO</strong> mode, GEXZORA runs Demo Simulation when no key is saved and automatically switches to the live upstream feed once a key is stored.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: "AUTO", title: "AUTO", sub: "Live if key set, else Demo" },
                      { id: "LIVE", title: "FORCE LIVE", sub: "Strict live upstream API only" },
                      { id: "DEMO", title: "FORCE DEMO", sub: "Simulated feed only" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        patchConfig(
                          { dataMode: m.id as DataSourceMode },
                          `Feed mode set to ${m.id}`
                        )
                      }
                      className={`rounded-xl border p-3 text-left transition ${
                        config.dataMode === m.id
                          ? "border-sky-500/60 bg-[#1d9bf0]/15 text-white"
                          : "border-white/[0.07] bg-black/40 text-slate-400 hover:border-white/20"
                      }`}
                    >
                      <div className="font-mono text-xs font-bold">{m.title}</div>
                      <div className="mt-0.5 text-[11px] opacity-80">{m.sub}</div>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="block font-mono text-[11px] font-semibold uppercase text-slate-400">
                    Upstream Feed Bearer API Key
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder="Paste upstream API key..."
                      className="min-w-[240px] flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      disabled={saving}
                      onClick={() =>
                        patchConfig(
                          { gexbotApiKey: apiKeyInput },
                          apiKeyInput.trim()
                            ? "Upstream API Key saved"
                            : "API Key cleared"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d9bf0] px-4 py-2 font-mono text-xs font-bold text-white hover:brightness-110"
                    >
                      <Save className="h-3.5 w-3.5" />
                      SAVE KEY
                    </button>
                    <button
                      disabled={testingKey}
                      onClick={handleTestKey}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 font-mono text-xs font-semibold text-slate-200 hover:bg-white/[0.08]"
                    >
                      {testingKey ? "TESTING..." : "TEST LIVE"}
                    </button>
                    {config.hasApiKey && (
                      <button
                        onClick={() =>
                          patchConfig(
                            { clearApiKey: true },
                            "Key removed; reverted to Demo"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {testResult && (
                    <div
                      className={`rounded-xl border p-3 font-mono text-[11px] ${
                        testResult.authEndpointOk
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                      }`}
                    >
                      <div>
                        {testResult.authEndpointOk
                          ? `OK • SPX majors verified in ${testResult.latencyMs}ms`
                          : `FAILED • ${testResult.error}`}
                      </div>
                      {testResult.sampleData && (
                        <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-black/60 p-2 text-[10px] text-slate-300">
                          {JSON.stringify(testResult.sampleData, null, 2)}
                        </pre>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Base URL
                    </label>
                    <input
                      type="text"
                      value={config.gexbotBaseUrl}
                      onChange={(e) =>
                        setConfig({ ...config, gexbotBaseUrl: e.target.value })
                      }
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Cache TTL (sec)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={config.cacheTtlSeconds}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          cacheTtlSeconds: Number(e.target.value) || 5,
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Client Poll (sec)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={120}
                      value={config.rthPollSeconds}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          rthPollSeconds: Number(e.target.value) || 3,
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/40 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Auto-Fallback to Demo on Upstream Failure
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Prevents downtime if upstream feed returns HTTP 429 or times out
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.fallbackToDemoOnError}
                    onChange={(e) =>
                      patchConfig({ fallbackToDemoOnError: e.target.checked })
                    }
                    className="h-4 w-4 accent-sky-500"
                  />
                </div>

                <button
                  onClick={() =>
                    patchConfig({
                      gexbotBaseUrl: config.gexbotBaseUrl,
                      cacheTtlSeconds: config.cacheTtlSeconds,
                      rthPollSeconds: config.rthPollSeconds,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-xs font-semibold text-white hover:bg-white/[0.08]"
                >
                  <Save className="h-3.5 w-3.5" />
                  SAVE ENGINE PARAMETERS
                </button>
              </section>

              <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#070a10] p-5 xl:col-span-5">
                <div className="flex items-center gap-2 border-b border-white/[0.07] pb-3">
                  <Server className="h-4 w-4 text-sky-400" />
                  <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                    Proxy Runtime Telemetry
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">KEY STATUS</div>
                    <div
                      className={`mt-1 font-bold ${
                        health?.configuredKeyPresent
                          ? "text-emerald-400"
                          : "text-amber-300"
                      }`}
                    >
                      {health?.configuredKeyPresent ? "ACTIVE" : "NONE"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">UPSTREAM RTT</div>
                    <div className="mt-1 font-bold text-white">
                      {health?.lastUpstreamLatencyMs !== null &&
                      health?.lastUpstreamLatencyMs !== undefined
                        ? `${health.lastUpstreamLatencyMs} ms`
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">LIVE CALLS</div>
                    <div className="mt-1 font-bold text-emerald-400">
                      {health?.totalLiveCalls ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">CACHE HITS</div>
                    <div className="mt-1 font-bold text-sky-400">
                      {health?.totalCacheHits ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">DEMO TICKS</div>
                    <div className="mt-1 font-bold text-amber-300">
                      {health?.totalDemoCalls ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-black/45 p-3">
                    <div className="text-[10px] text-slate-500">HTTP 429</div>
                    <div className="mt-1 font-bold text-rose-400">
                      {health?.total429Errors ?? 0}
                    </div>
                  </div>
                </div>

                {health?.lastError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 font-mono text-[11px] text-rose-200">
                    LAST ERROR: {health.lastError}
                  </div>
                )}

                {health?.lastError && (
                  <p className="text-[11px] text-rose-300">
                    Visitors are seeing sample data. Check the feed key, then press Test Live.
                  </p>
                )}

                {/* Supabase Cloud Auth & Postgres Panel */}
                <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cloud className="h-4 w-4 text-emerald-400" />
                      <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                        Supabase Cloud & Auth
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        supabaseStatus?.tablesReady
                          ? "bg-emerald-500/15 text-emerald-300"
                          : supabaseStatus?.authConnected
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {supabaseStatus?.tablesReady
                        ? "FULL CLOUD SYNC"
                        : supabaseStatus?.authConnected
                        ? "AUTH LIVE • DB PENDING"
                        : "LOCAL ONLY"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px]">
                    <div className="rounded-xl border border-white/[0.06] bg-black/45 p-2.5">
                      <div className="flex items-center gap-1 text-[10px] text-slate-500">
                        <ShieldCheck className="h-3 w-3 text-emerald-400" />
                        AUTH & JWKS
                      </div>
                      <div
                        className={`mt-1 font-bold ${
                          supabaseStatus?.authConnected
                            ? "text-emerald-400"
                            : "text-amber-300"
                        }`}
                      >
                        {supabaseStatus?.authConnected
                          ? `LIVE (${supabaseStatus.authUsersCount ?? 0} users)`
                          : "NOT CONNECTED"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.06] bg-black/45 p-2.5">
                      <div className="text-[10px] text-slate-500">
                        POSTGRES TABLES
                      </div>
                      <div
                        className={`mt-1 font-bold ${
                          supabaseStatus?.tablesReady
                            ? "text-emerald-400"
                            : "text-amber-300"
                        }`}
                      >
                        {supabaseStatus
                          ? `${supabaseStatus.presentTables.length}/${
                              supabaseStatus.presentTables.length +
                              supabaseStatus.missingTables.length
                            } READY`
                          : "CHECKING..."}
                      </div>
                    </div>
                  </div>

                  {supabaseStatus && !supabaseStatus.tablesReady && (
                    <div className="space-y-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 text-[11px] text-amber-200/90">
                      <div>
                        Supabase Auth is live! To also store users, plans, alerts & snapshots in Supabase Postgres, run{" "}
                        <code className="text-white">supabase/schema.sql</code> in Supabase SQL Editor, then click Sync below.
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                        <button
                          type="button"
                          onClick={handleCopySql}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-black/40 px-2.5 py-1.5 font-bold text-amber-200 hover:bg-amber-500/15"
                        >
                          <Copy className="h-3 w-3" /> COPY SCHEMA.SQL
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowSqlPreview((v) => !v)}
                          className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-slate-300 hover:text-white"
                        >
                          {showSqlPreview ? "HIDE SQL" : "VIEW SQL"}
                        </button>
                        <button
                          type="button"
                          disabled={syncingSupabase}
                          onClick={handleSyncSupabase}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1d9bf0] px-2.5 py-1.5 font-bold text-white hover:brightness-110 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${
                              syncingSupabase ? "animate-spin" : ""
                            }`}
                          />
                          {syncingSupabase ? "SYNCING..." : "VERIFY & SYNC DB"}
                        </button>
                      </div>
                      {showSqlPreview && schemaSql && (
                        <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-white/10 bg-black/75 p-2.5 font-mono text-[10px] text-slate-300">
                          {schemaSql}
                        </pre>
                      )}
                    </div>
                  )}

                  {supabaseStatus?.tablesReady && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2 font-mono text-[11px] text-emerald-300">
                      <span>Supabase Postgres tables online & synced</span>
                      <button
                        type="button"
                        disabled={syncingSupabase}
                        onClick={handleSyncSupabase}
                        className="rounded-lg border border-emerald-400/35 bg-black/40 px-2.5 py-1 text-[10px] hover:bg-emerald-500/15"
                      >
                        {syncingSupabase ? "SYNCING..." : "FORCE RESYNC"}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: TICKER REGISTRY */}
          {activeTab === "tickers" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddTicker}
                className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/[0.08] bg-[#070a10] p-4"
              >
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                    Symbol
                  </label>
                  <input
                    type="text"
                    value={newTickerSymbol}
                    onChange={(e) => setNewTickerSymbol(e.target.value)}
                    placeholder="META"
                    className="w-28 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs uppercase text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                    Asset Name
                  </label>
                  <input
                    type="text"
                    value={newTickerName}
                    onChange={(e) => setNewTickerName(e.target.value)}
                    placeholder="Meta Platforms"
                    className="w-44 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                    Category
                  </label>
                  <select
                    value={newTickerCategory}
                    onChange={(e) =>
                      setNewTickerCategory(
                        e.target.value as TickerConfig["category"]
                      )
                    }
                    className="rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                  >
                    <option value="Indices">Indices</option>
                    <option value="ETFs">ETFs</option>
                    <option value="Mag 7">Mag 7</option>
                    <option value="Futures Proxy">Futures Proxy</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                    Futures Pair (Opt)
                  </label>
                  <input
                    type="text"
                    value={newTickerFutures}
                    onChange={(e) => setNewTickerFutures(e.target.value)}
                    placeholder="ES_SPX"
                    className="w-28 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs uppercase text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d9bf0] px-4 py-1.5 font-mono text-xs font-bold text-white hover:brightness-110"
                >
                  <Plus className="h-3.5 w-3.5" /> ADD SYMBOL
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070a10]">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Symbol</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Futures Basis</th>
                      <th className="px-4 py-3">Enabled</th>
                      <th className="px-4 py-3">Featured</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {config.tickers.map((t) => (
                      <tr key={t.symbol} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-bold text-white">
                          {t.symbol}
                        </td>
                        <td className="px-4 py-2.5 font-sans text-slate-300">
                          {t.name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400">{t.category}</td>
                        <td className="px-4 py-2.5 text-sky-300">
                          {t.futuresPair || "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={t.enabled}
                            onChange={(e) => {
                              const next = config.tickers.map((item) =>
                                item.symbol === t.symbol
                                  ? { ...item, enabled: e.target.checked }
                                  : item
                              );
                              patchConfig({ tickers: next }, `${t.symbol} updated`);
                            }}
                            className="h-4 w-4 accent-sky-500"
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={t.featured}
                            onChange={(e) => {
                              const next = config.tickers.map((item) =>
                                item.symbol === t.symbol
                                  ? { ...item, featured: e.target.checked }
                                  : item
                              );
                              patchConfig({ tickers: next }, `${t.symbol} updated`);
                            }}
                            className="h-4 w-4 accent-amber-400"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => handleRemoveTicker(t.symbol)}
                            className="rounded border border-rose-500/30 bg-rose-500/10 p-1 text-rose-300 hover:bg-rose-500/20"
                            title="Remove ticker"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: FLAGS, NT8 & BANNER */}
          {activeTab === "features" && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <section className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-5 xl:col-span-7">
                <h2 className="mb-3 border-b border-white/[0.07] pb-2 font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Terminal Engines, Greeks & Desktop Suites
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {featureItems.map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-black/40 p-3 transition hover:border-white/20"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500">{item.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.features[item.key]}
                        onChange={(e) =>
                          patchConfig(
                            {
                              features: {
                                ...config.features,
                                [item.key]: e.target.checked,
                              },
                            },
                            `${item.label} ${e.target.checked ? "ON" : "OFF"}`
                          )
                        }
                        className="h-4 w-4 accent-sky-500"
                      />
                    </label>
                  ))}
                </div>

                {config.indicators && (
                  <div className="mt-5 rounded-xl border border-white/[0.08] bg-black/45 p-4">
                    <div className="mb-3 font-mono text-[11px] font-bold uppercase text-sky-300">
                      NinjaTrader 8 & ATAS Release Controls
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-slate-500">
                          NT8 Version
                        </label>
                        <input
                          type="text"
                          value={config.indicators.nt8Version}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              indicators: {
                                ...config.indicators!,
                                nt8Version: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#05070b] px-2.5 py-1.5 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-slate-500">
                          ATAS Version
                        </label>
                        <input
                          type="text"
                          value={config.indicators.atasVersion}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              indicators: {
                                ...config.indicators!,
                                atasVersion: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#05070b] px-2.5 py-1.5 font-mono text-xs text-white"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        patchConfig(
                          { indicators: config.indicators },
                          "Indicator release versions saved"
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1d9bf0] px-4 py-1.5 font-mono text-xs font-bold text-white hover:brightness-110"
                    >
                      <Save className="h-3.5 w-3.5" /> SAVE RELEASES
                    </button>
                  </div>
                )}
              </section>

              <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#070a10] p-5 xl:col-span-5">
                <h2 className="border-b border-white/[0.07] pb-2 font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Kill Switch & Global Announcement
                </h2>

                <div className="flex items-center justify-between rounded-xl border border-rose-500/35 bg-rose-950/20 p-3.5">
                  <div>
                    <div className="font-mono text-xs font-bold text-rose-200">
                      MAINTENANCE KILL SWITCH
                    </div>
                    <div className="text-[11px] text-rose-300/75">
                      Returns HTTP 503 on /api/gex across all users
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.maintenanceMode}
                    onChange={(e) =>
                      patchConfig({ maintenanceMode: e.target.checked })
                    }
                    className="h-4 w-4 accent-rose-500"
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-black/45 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-white">
                      TOP TICKER BANNER
                    </span>
                    <input
                      type="checkbox"
                      checked={config.announcementBanner.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcementBanner: {
                            ...config.announcementBanner,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-sky-500"
                    />
                  </div>
                  <select
                    value={config.announcementBanner.severity}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        announcementBanner: {
                          ...config.announcementBanner,
                          severity: e.target.value as
                            | "info"
                            | "warning"
                            | "critical",
                        },
                      })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#05070b] px-2.5 py-1.5 font-mono text-xs text-white"
                  >
                    <option value="info">INFO (BLUE)</option>
                    <option value="warning">WARNING (AMBER)</option>
                    <option value="critical">CRITICAL (RED)</option>
                  </select>
                  <textarea
                    rows={3}
                    value={config.announcementBanner.text}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        announcementBanner: {
                          ...config.announcementBanner,
                          text: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#05070b] p-2.5 font-mono text-xs text-white"
                  />
                  <button
                    onClick={() =>
                      patchConfig(
                        { announcementBanner: config.announcementBanner },
                        "Banner saved"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d9bf0] px-4 py-1.5 font-mono text-xs font-bold text-white hover:brightness-110"
                  >
                    <Save className="h-3.5 w-3.5" /> SAVE BANNER
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: LIVE PLAN EDITOR & USERS */}
          {activeTab === "users" && (
            <div className="space-y-5">
              {/* Editable Plans (Syncs Live to Home Page Pricing) */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                      Subscription Plans (Syncs Directly to Home Page Pricing)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Adjust monthly pricing, data delay, and session limits live.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 font-mono text-xs">
                      <span className="text-[10px] text-slate-400">
                        GUEST ACCESS:
                      </span>
                      <select
                        value={config.guestPlanId || "pro"}
                        onChange={(e) =>
                          patchConfig(
                            { guestPlanId: e.target.value },
                            `Guest default plan set to ${e.target.value}`
                          )
                        }
                        className="bg-transparent font-bold text-sky-300 focus:outline-none"
                      >
                        {config.plans.map((p) => (
                          <option key={p.id} value={p.id} className="bg-[#070a10]">
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() =>
                        patchConfig(
                          { plans: config.plans },
                          "Pricing plans updated on Home Page"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d9bf0] px-4 py-2 font-mono text-xs font-bold text-white hover:brightness-110"
                    >
                      <Save className="h-3.5 w-3.5" /> SAVE PLANS
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {config.plans.map((p, idx) => (
                    <div
                      key={p.id}
                      className="space-y-3 rounded-xl border border-white/[0.08] bg-black/45 p-4 font-mono"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-white">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-sky-400">
                          ID: {p.id}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[10px]">
                        <div>
                          <label className="mb-1 block text-slate-500">
                            Price ($/mo)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={p.priceMonthly}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              const next = config.plans.map((pl, i) =>
                                i === idx ? { ...pl, priceMonthly: val } : pl
                              );
                              setConfig({ ...config, plans: next });
                            }}
                            className="w-full rounded border border-white/15 bg-[#05070b] px-2 py-1 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-slate-500">
                            Delay (s)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={p.delaySeconds}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              const next = config.plans.map((pl, i) =>
                                i === idx ? { ...pl, delaySeconds: val } : pl
                              );
                              setConfig({ ...config, plans: next });
                            }}
                            className="w-full rounded border border-white/15 bg-[#05070b] px-2 py-1 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-slate-500">
                            Devices
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={p.maxConcurrentSessions}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 1;
                              const next = config.plans.map((pl, i) =>
                                i === idx
                                  ? { ...pl, maxConcurrentSessions: val }
                                  : pl
                              );
                              setConfig({ ...config, plans: next });
                            }}
                            className="w-full rounded border border-white/15 bg-[#05070b] px-2 py-1 text-xs text-white tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Provision User + Search */}
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#070a10] p-4">
                <form
                  onSubmit={handleAddUser}
                  className="flex flex-wrap items-end gap-3"
                >
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="desk@quant.io"
                      className="w-52 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Name
                    </label>
                    <input
                      type="text"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Trader Name"
                      className="w-36 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Password
                    </label>
                    <input
                      type="text"
                      minLength={6}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="password123"
                      className="w-32 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Role
                    </label>
                    <select
                      value={newUserRole}
                      onChange={(e) =>
                        setNewUserRole(e.target.value as "USER" | "ADMIN")
                      }
                      className="rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    >
                      <option value="USER">USER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-slate-500">
                      Tier
                    </label>
                    <select
                      value={newUserPlan}
                      onChange={(e) => setNewUserPlan(e.target.value)}
                      className="rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-white"
                    >
                      {config.plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d9bf0] px-4 py-1.5 font-mono text-xs font-bold text-white hover:brightness-110"
                  >
                    <Plus className="h-3.5 w-3.5" /> PROVISION
                  </button>
                </form>

                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter users..."
                    className="rounded-lg border border-white/15 bg-black/50 py-1.5 pl-8 pr-3 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070a10]">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Account</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Tier</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Sessions</th>
                      <th className="px-4 py-3">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5">
                          <div className="font-sans font-semibold text-white">
                            {u.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.email}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateUser(u.id, {
                                role: u.role === "ADMIN" ? "USER" : "ADMIN",
                              })
                            }
                            title="Toggle role"
                            className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                              u.role === "ADMIN"
                                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                : "border-white/10 bg-white/[0.03] text-slate-400"
                            }`}
                          >
                            {u.role || "USER"}
                          </button>
                        </td>
                        <td className="px-4 py-2.5">
                          <select
                            value={u.planId}
                            onChange={(e) =>
                              handleUpdateUser(u.id, { planId: e.target.value })
                            }
                            className="rounded border border-white/15 bg-black/50 px-2 py-1 text-xs text-white"
                          >
                            {config.plans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              u.status === "ACTIVE"
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-300">
                          {u.activeSessions}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleUpdateUser(u.id, {
                                  status:
                                    u.status === "ACTIVE"
                                      ? "SUSPENDED"
                                      : "ACTIVE",
                                })
                              }
                              className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[10px] hover:bg-white/[0.08]"
                            >
                              {u.status === "ACTIVE" ? "SUSPEND" : "ACTIVATE"}
                            </button>
                            {u.activeSessions > 0 && (
                              <button
                                onClick={() =>
                                  handleUpdateUser(u.id, { kickSessions: true })
                                }
                                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[10px] text-amber-300 hover:bg-amber-500/20"
                              >
                                KICK
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.email)}
                              title="Delete user"
                              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-rose-300 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT TRAIL */}
          {activeTab === "logs" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#070a10] p-4">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter events..."
                    className="w-64 rounded-lg border border-white/15 bg-black/50 py-1.5 pl-8 pr-3 font-mono text-xs text-white"
                  />
                </div>
                <button
                  onClick={exportAuditLogs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-slate-200 hover:bg-white/[0.08]"
                >
                  <Download className="h-3.5 w-3.5 text-sky-400" />
                  EXPORT JSON
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070a10]">
                <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                  <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 text-[11px] text-slate-500">
                          {new Date(l.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-sky-400">
                          {l.actor}
                        </td>
                        <td className="px-4 py-2.5 text-white">{l.action}</td>
                        <td className="px-4 py-2.5 font-sans text-slate-300">
                          {l.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
