"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  BookOpen,
  Diamond,
  Gauge,
  Layers,
  LayoutGrid,
  Minus,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Share2,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { GexCategory, GexTerminalPayload, TickerConfig } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";
import GexzoraBrand from "./GexzoraBrand";
import GlimpzBackButton from "./GlimpzBackButton";
import GlimpzAiExplain from "./GlimpzAiExplain";
import GlimpzSplitButton from "./GlimpzSplitButton";
import DemoDataNotice from "./DemoDataNotice";
import { ThemeToggleButton } from "./ThemeProvider";
import { downloadLevelShareCard, playLevelChime } from "@/lib/level-share-card";
import { PlaybookSection } from "./MonitorPlaybook";
import {
  type MonitorModel,
  FLOW_MEANING,
  buildMonitorModel,
  buildPlainSummary,
  buildPlaybook,
  fmtLevel,
  RULES,
  type Conviction,
  type FlowSignal,
  type RegimeState,
  type ScenarioId,
} from "@/lib/monitor-logic";
import { formatClock, useClassicSettings } from "@/lib/classic-settings";
import { useMarketStatus } from "@/lib/market-status";

const SCENARIOS: { id: ScenarioId; title: string; sub: string }[] = [
  { id: "positive", title: "Positive gamma", sub: "Pin & chop — fade the edges" },
  { id: "negative", title: "Negative gamma", sub: "Trend day — don't fade it" },
  { id: "neutral", title: "Neutral", sub: "No edge — the tool says wait" },
  {
    id: "breakout",
    title: "Breakout tell",
    sub: "Gamma rising ABOVE — don't short the wall",
  },
];

const REGIME_STYLE: Record<
  RegimeState,
  { badge: string; text: string }
> = {
  POSITIVE: {
    badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    text: "POSITIVE",
  },
  NEGATIVE: {
    badge: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    text: "NEGATIVE",
  },
  NEUTRAL: {
    badge: "border-slate-500/40 bg-slate-500/10 text-slate-300",
    text: "NEUTRAL",
  },
};

const CONVICTION_STYLE: Record<Conviction, string> = {
  HIGH: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  MEDIUM: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  LOW: "border-slate-500/30 bg-slate-500/10 text-slate-400",
};

const CONVICTION_PCT: Record<Conviction, number> = {
  HIGH: 100,
  MEDIUM: 62,
  LOW: 28,
};

const FLOW_STYLE: Record<
  FlowSignal,
  { label: string; cls: string; icon: React.ReactNode }
> = {
  PIN: {
    label: "PIN",
    cls: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    icon: <Diamond className="h-4 w-4 fill-current" />,
  },
  ABOVE: {
    label: "RISING ABOVE",
    cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    icon: <TrendingUp className="h-4 w-4" />,
  },
  BELOW: {
    label: "RISING BELOW",
    cls: "border-rose-400/40 bg-rose-400/10 text-rose-300",
    icon: <TrendingDown className="h-4 w-4" />,
  },
  DRAIN: {
    label: "FALLING",
    cls: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    icon: <TrendingDown className="h-4 w-4" />,
  },
  QUIET: {
    label: "QUIET",
    cls: "border-slate-500/40 bg-slate-500/10 text-slate-400",
    icon: <Minus className="h-4 w-4" />,
  },
};

const NAV_PAGES = [
  { href: "/classic", title: "Z-Gamma", icon: BarChart3 },
  { href: "/state", title: "D-Pulse", icon: Layers },
  { href: "/orderflow", title: "Velocity-X", icon: Activity },
  { href: "/radar", title: "Market Radar", icon: LayoutGrid },
  { href: "/monitor", title: "Gexzora Glimpz", icon: Gauge, active: true },
] as const;

const signed = (n: number, digits = 0) =>
  `${n >= 0 ? "+" : "−"}${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

/** A new label must last this long before the page switches to it. */
const HOLD_MS = 15_000;

/**
 * Numbers update live, but the words (regime, flow signal, scenario) only change
 * after the new reading has held for HOLD_MS, so they do not flip every second.
 */
function useSteadyModel(model: MonitorModel | null, resetKey: string) {
  const held = useRef<{
    key: string;
    reset: string;
    shown: MonitorModel;
    pending: { key: string; since: number } | null;
  } | null>(null);

  if (!model) return null;
  const keyOf = (m: MonitorModel) =>
    [m.regime.state, m.regime.conviction, m.flow.signal, m.flow.focusStrike, m.scenario].join("|");
  const now = Date.now();
  const key = keyOf(model);
  const h = held.current;

  if (!h || h.reset !== resetKey) {
    held.current = { key, reset: resetKey, shown: model, pending: null };
    return model;
  }
  if (key === h.key) {
    h.pending = null;
    h.shown = model;
    return model;
  }
  if (!h.pending || h.pending.key !== key) h.pending = { key, since: now };
  if (now - h.pending.since >= HOLD_MS) {
    held.current = { key, reset: resetKey, shown: model, pending: null };
    return model;
  }
  const keep = h.shown;
  return {
    ...model,
    regime: { ...model.regime, state: keep.regime.state, conviction: keep.regime.conviction, guidance: keep.regime.guidance },
    flow: { ...model.flow, signal: keep.flow.signal, focusStrike: keep.flow.focusStrike, headline: keep.flow.headline },
    scenario: keep.scenario,
  };
}

const money = (n: number) =>
  `${n >= 0 ? "+" : "−"}$${formatCompactNumber(Math.abs(n))}`;

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-h-[392px] flex-col rounded-2xl border border-white/[0.08] bg-[#090d16] p-5">
      <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function SessionMonitor() {
  const { settings } = useClassicSettings();
  const [ticker, setTicker] = useState("SPX");
  const [category, setCategory] = useState<GexCategory>("zero");
  const [useFutures, setUseFutures] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [payload, setPayload] = useState<GexTerminalPayload | null>(null);
  const [tickers, setTickers] = useState<TickerConfig[]>([]);
  const [pollSec, setPollSec] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowSec, setNowSec] = useState<number | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const reqSeqRef = useRef(0);

  useEffect(() => {
    const sym = new URLSearchParams(window.location.search).get("ticker");
    if (sym) setTicker(sym.toUpperCase());
  }, []);

  useEffect(() => {
    setNowSec(Math.floor(Date.now() / 1000));
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(
    async (opts?: { foreground?: boolean }) => {
      const seq = ++reqSeqRef.current;
      if (opts?.foreground) {
        abortRef.current?.abort();
        setLoading(true);
      } else if (abortRef.current) {
        // Background poll: skip if a fetch is already active
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(
          `/api/gex?ticker=${encodeURIComponent(ticker)}&pkg=classic&category=${category}`,
          { cache: "no-store", signal: controller.signal }
        );
        const data = await res.json();
        if (seq !== reqSeqRef.current) return;
        if (!res.ok) {
          setError(data.error || "Failed to load feed");
          return;
        }
        setError(null);
        setPayload(data.payload);
        if (data.publicConfig?.tickers) setTickers(data.publicConfig.tickers);
        if (data.publicConfig?.rthPollSeconds) {
          setPollSec(Math.max(1, data.publicConfig.rthPollSeconds));
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (seq !== reqSeqRef.current) return;
        setError(e instanceof Error ? e.message : "Network error");
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [ticker, category]
  );

  useEffect(() => {
    load({ foreground: true });
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [load]);

  // Zero-delay 1s polling loop
  useEffect(() => {
    if (!autoRefresh) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = async () => {
      await load();
      if (!cancelled) {
        timer = setTimeout(tick, Math.max(1, pollSec) * 1000);
      }
    };
    timer = setTimeout(tick, Math.max(1, pollSec) * 1000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [autoRefresh, load, pollSec]);

  const futures = payload?.futures;
  const applyFutures = useFutures && !!futures;
  const conv = useCallback(
    (p: number) =>
      applyFutures && futures ? p * futures.multiplier + futures.additive : p,
    [applyFutures, futures]
  );
  const symbol = applyFutures && futures ? futures.futuresSymbol : ticker;

  const rawModel = useMemo(
    () => (payload ? buildMonitorModel(payload, conv) : null),
    [payload, conv]
  );
  const model = useSteadyModel(rawModel, `${ticker}|${category}|${useFutures}`);

  const plain = model ? buildPlainSummary(model) : null;

  // Interleave spot / zero-gamma markers into the strike ladder by price
  const ladder = useMemo(() => {
    if (!model) return [];
    type Item =
      | { kind: "wall"; price: number; wall: (typeof model.walls)[number] }
      | { kind: "spot"; price: number }
      | { kind: "zg"; price: number };
    const items: Item[] = [
      ...model.walls.map((w) => ({
        kind: "wall" as const,
        price: w.strike,
        wall: w,
      })),
      { kind: "spot", price: model.regime.spot },
      { kind: "zg", price: model.regime.zeroGamma },
    ];
    return items.sort((a, b) => b.price - a.price);
  }, [model]);

  const market = useMarketStatus();
  const feedLive = payload?.source === "LIVE_GEXBOT";
  const isLive = feedLive && market?.phase === "open";
  const [soundAlerts, setSoundAlerts] = useState(false);
  const lastChimeAtRef = useRef<number>(0);

  useEffect(() => {
    if (!payload || !model) return;
    document.title = `${symbol} ${model.regime.spot.toFixed(2)} · ${model.regime.state.toUpperCase()} | GEXZORA`;

    if (soundAlerts) {
      const now = Date.now();
      if (now - lastChimeAtRef.current > 60_000) {
        const spot = payload.spot;
        const tol = spot * 0.0005;
        if (Math.abs(spot - payload.majors.callWall) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("ceiling");
        } else if (Math.abs(spot - payload.majors.putWall) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("floor");
        } else if (Math.abs(spot - payload.majors.zeroGamma) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("flip");
        }
      }
    }
  }, [payload, model, symbol, soundAlerts]);

  useEffect(() => {
    return () => {
      document.title = "GEXZORA | Gexzora Glimpz — Regime, Walls & Flow";
    };
  }, []);

  const playbook = useMemo(
    () => (model ? buildPlaybook(model, { feedLive: !!feedLive, marketOpen: market ? market.phase === "open" : undefined }) : null),
    [model, feedLive, market]
  );

  const stale =
    !!payload &&
    feedLive &&
    market?.phase === "open" &&
    nowSec !== null &&
    nowSec - payload.timestamp > 120;

  const clock =
    nowSec === null
      ? "—"
      : formatClock(nowSec, settings, {
          seconds: settings.showSeconds,
          zoneName: true,
        });

  return (
    <div className="gz-font-sans flex min-h-screen flex-col bg-[#030509] text-[#dce3ee]">
      {guideOpen && (
        <MonitorGuide
          onClose={() => setGuideOpen(false)}
          category={category}
          example={
            model
              ? {
                  sym: symbol,
                  spot: fmtLevel(model.regime.spot),
                  zg: fmtLevel(model.regime.zeroGamma),
                  delta: signed(model.regime.delta),
                  cw: model.walls.find((w) => w.strongest && w.net >= 0)
                    ? fmtLevel(model.walls.find((w) => w.strongest && w.net >= 0)!.strike)
                    : "none in range",
                  pw: model.walls.find((w) => w.strongest && w.net < 0)
                    ? fmtLevel(model.walls.find((w) => w.strongest && w.net < 0)!.strike)
                    : "none in range",
                  state: model.regime.state,
                  conviction: model.regime.conviction,
                  flow: model.flow.signal,
                  scenario: model.scenario,
                }
              : null
          }
        />
      )}

      {/* Unified GEXZORA Terminal Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060910]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-2 px-3 py-1.5">
          {/* Left: Brand + Unified Page Tabs */}
          <div className="flex shrink-0 items-center gap-2.5 lg:min-w-0 lg:shrink">
            <Link href="/" className="shrink-0">
              <GexzoraBrand compact />
            </Link>
            <div className="hidden h-5 w-px bg-white/10 sm:block" />
            <GlimpzBackButton />
            <div className="hidden min-w-0 items-center gap-1 overflow-x-auto lg:flex">
              {NAV_PAGES.map((p) => {
                const Icon = p.icon;
                const active = "active" in p && p.active;
                return (
                  <React.Fragment key={p.href}>
                  {"active" in p && p.active && (
                    <GlimpzSplitButton ticker={ticker} />
                  )}
                  <Link
                    href={p.href}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                      active
                        ? "border border-amber-400/50 bg-amber-400/15 text-white"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? "text-amber-400" : "text-slate-500"
                      }`}
                    />
                    <span>{p.title}</span>
                  </Link>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Right: Ticker, Expiration, Futures Conv, Live 1s, Guide */}
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
            <select
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0b101b] px-2 py-1.5 font-bold text-white focus:border-sky-400 focus:outline-none"
              aria-label="Underlying ticker"
            >
              {(tickers.length ? tickers : [{ symbol: ticker } as TickerConfig]).map(
                (t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                )
              )}
            </select>

            <div className="hidden rounded-lg border border-white/10 bg-[#0b101b] p-0.5 sm:flex">
              {(
                [
                  { id: "zero", label: "0DTE" },
                  { id: "one", label: "1DTE" },
                  { id: "full", label: "Full" },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-md px-2 py-1 font-semibold transition ${
                    category === c.id
                      ? "bg-[#1d9bf0]/25 text-sky-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!futures}
              onClick={() => setUseFutures((v) => !v)}
              title="Convert index levels to futures contract prices"
              className={`hidden rounded-lg border px-2.5 py-1.5 font-semibold transition disabled:opacity-40 md:inline-block ${
                applyFutures
                  ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-300"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
              }`}
            >
              {futures ? `${futures.futuresSymbol} Conv` : "Spot"}
            </button>

            {(() => {
              const marketClosed = market && market.phase !== "open";
              if (marketClosed) {
                return (
                  <span
                    title={`${market.label} — ${market.hint}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-800/60 px-2 py-1 font-semibold text-slate-400"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                    <span>{market.label}</span>
                  </span>
                );
              }
              if (feedLive) {
                return (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    <span>LIVE</span>
                  </span>
                );
              }
              return (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-bold text-amber-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <span>DEMO</span>
                </span>
              );
            })()}

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-slate-300 hover:text-white lg:inline-flex"
              title="Toggle 1s live updates"
            >
              {autoRefresh ? (
                <Pause className="h-3 w-3 text-emerald-400" />
              ) : (
                <Play className="h-3 w-3 text-slate-400" />
              )}
              <span>{autoRefresh ? `${pollSec}s` : "Paused"}</span>
            </button>

            <button
              type="button"
              onClick={() => load({ foreground: true })}
              className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-300 hover:text-white"
              title="Refresh now"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setSoundAlerts((v) => !v)}
              title={
                soundAlerts
                  ? "Mute level proximity chime"
                  : "Enable audio chime when price touches key walls"
              }
              aria-label="Toggle level audio chime"
              className={`hidden items-center rounded-lg border px-2 py-1.5 transition lg:inline-flex ${
                soundAlerts
                  ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {soundAlerts ? (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={!payload}
              onClick={() => {
                if (payload) {
                  downloadLevelShareCard(payload, {
                    showFutures: applyFutures,
                    regimeLabel: model
                      ? `${model.regime.state.toUpperCase()} (${model.regime.conviction.toUpperCase()})`
                      : undefined,
                  });
                }
              }}
              title="Download shareable PNG level card"
              className="hidden items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-bold text-slate-200 hover:bg-white/[0.08] disabled:opacity-40 lg:inline-flex"
            >
              <Share2 className="h-3 w-3 text-sky-400" />
              <span>Share</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <BookOpen className="h-3 w-3" />
              <span>Guide</span>
            </button>

            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <DemoDataNotice source={payload?.source} />

      {/* Main Session Monitor Workspace */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5">
        {/* Status Strip */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-white">
              {symbol} GEXZORA GLIMPZ
            </span>
            <span>•</span>
            <span className="uppercase text-sky-300">
              {category === "zero"
                ? "0DTE"
                : category === "one"
                ? "1DTE"
                : "Full Chain"}
            </span>
            <span>•</span>
            <span className="tabular-nums">{clock}</span>
          </div>
          <div className="flex items-center gap-2">
            {market && (
              <span className="text-[11px] text-slate-400">
                <strong className="text-slate-200">{market.label}</strong> —{" "}
                {isLive ? "streaming live" : market.hint}
              </span>
            )}
          </div>
        </div>

        {model && (
          <GlimpzAiExplain
            model={model}
            ticker={symbol}
            expiry={category === "zero" ? "0DTE" : category === "one" ? "1DTE" : "Full Chain"}
            demo={!feedLive}
          />
        )}

        {payload && (
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
            <span className={feedLive ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
              {feedLive ? "Live market data" : "Sample data"}
            </span>
            <span>
              Data time{" "}
              {formatClock(payload.timestamp, settings, {
                seconds: true,
                zoneName: true,
              })}
            </span>
            <span>{model?.strikeCount ?? 0} strikes read</span>
            {stale && (
              <span className="font-semibold text-rose-300">
                Data is {Math.round(((nowSec ?? 0) - payload.timestamp) / 60)} min old.
                Press refresh.
              </span>
            )}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Compact Single-Line Action Strip */}
        {plain && model && (
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              plain.tone === "calm"
                ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                : plain.tone === "fast"
                ? "border-rose-500/35 bg-rose-500/[0.08]"
                : "border-slate-500/30 bg-slate-500/[0.08]"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                  plain.tone === "calm"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : plain.tone === "fast"
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-slate-500/20 text-slate-300"
                }`}
              >
                {plain.tone === "calm"
                  ? "CALM RANGE"
                  : plain.tone === "fast"
                  ? "FAST MARKET"
                  : "FLIP ZONE"}
              </span>
              <span className="font-semibold text-white">{plain.action}</span>
              <span className="hidden text-slate-500 md:inline">•</span>
              <span className="hidden font-mono text-[11px] text-slate-300 md:inline">
                Δ vs ZG: {signed(model.regime.delta)} pts • Flow:{" "}
                <strong className="text-white">
                  {FLOW_STYLE[model.flow.signal].label}
                </strong>
                {model.flow.focusStrike
                  ? ` @ ${fmtLevel(model.flow.focusStrike)}`
                  : ""}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSoundAlerts((v) => !v)}
              title={
                soundAlerts
                  ? "Mute level proximity chime"
                  : "Enable audio chime when price touches key walls"
              }
              aria-label="Toggle level audio chime"
              className={`hidden items-center rounded-lg border px-2 py-1.5 transition sm:inline-flex ${
                soundAlerts
                  ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {soundAlerts ? (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={!payload}
              onClick={() => {
                if (payload) {
                  downloadLevelShareCard(payload, {
                    showFutures: applyFutures,
                    regimeLabel: model
                      ? `${model.regime.state.toUpperCase()} (${model.regime.conviction.toUpperCase()})`
                      : undefined,
                  });
                }
              }}
              title="Download shareable PNG level card"
              className="hidden items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-bold text-slate-200 hover:bg-white/[0.08] disabled:opacity-40 sm:inline-flex"
            >
              <Share2 className="h-3 w-3 text-sky-400" />
              <span>Share</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="shrink-0 font-mono text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
            >
              Guide →
            </button>
          </div>
        )}

        {/* 3 Core Cards: Regime | Walls Ladder | Flow Lookbacks */}
        {!model ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#090d16] px-4 py-24 text-center text-sm text-slate-500">
            Loading live Gexzora Glimpz for {symbol}…
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.45fr_1fr]">
            {/* REGIME */}
            <Card title="Regime">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`rounded-xl border px-4 py-2 text-2xl font-bold tracking-wide ${
                    REGIME_STYLE[model.regime.state].badge
                  }`}
                >
                  {REGIME_STYLE[model.regime.state].text}
                </span>
                {model.regime.state !== "NEUTRAL" && (
                  <span
                    title={`Based on distance from the flip line: HIGH from ${RULES.highPct * 100}%, MEDIUM from ${RULES.mediumPct * 100}%`}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      CONVICTION_STYLE[model.regime.conviction]
                    }`}
                  >
                    {model.regime.conviction} conviction
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm text-slate-300">
                Price is{" "}
                <strong className="text-white">
                  {fmtLevel(Math.abs(model.regime.delta))} pts (
                  {(model.regime.deltaPct * 100).toFixed(2)}%)
                </strong>{" "}
                {model.regime.state === "NEUTRAL"
                  ? "from the flip line, close enough to count as sitting on it."
                  : model.regime.delta >= 0
                  ? "above the flip line."
                  : "below the flip line."}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-y-5">
                <Stat label="Spot" value={fmtLevel(model.regime.spot)} />
                <Stat
                  label="Zero gamma"
                  value={fmtLevel(model.regime.zeroGamma)}
                />
                <Stat
                  label="Δ vs ZG"
                  value={signed(model.regime.delta)}
                  tone={model.regime.delta >= 0 ? "pos" : "neg"}
                />
                <Stat
                  label="Net Vol GEX"
                  value={formatCompactNumber(payload?.sumGexVol ?? 0)}
                />
              </div>

              <p className="mt-auto border-t border-white/[0.07] pt-4 text-[15px] leading-relaxed text-slate-300">
                {model.regime.guidance}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Flip line = the exact price where dealer hedging switches from
                mean-reverting (above) to trend-chasing (below).
              </p>
            </Card>

            {/* WALLS */}
            <Card title={`Walls — net dealer gamma (${model.wallBasis})`}>
              <p className="-mt-2 mb-3 text-xs text-slate-500">
                <span className="text-emerald-400">Green</span> = sticky ceiling
                / support · <span className="text-rose-400">Red</span> = fast
                acceleration zone · boxed = strongest wall
              </p>
              <div className="flex flex-1 flex-col justify-center gap-1.5">
                {ladder.map((it, i) => {
                  if (it.kind === "spot") {
                    return (
                      <div key="spot" className="relative flex h-6 items-center">
                        <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-400/70" />
                        <span className="relative z-10 rounded-md bg-cyan-400 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#03141a]">
                          {fmtLevel(it.price)}
                        </span>
                        <span className="relative z-10 ml-[48%] h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_10px_3px_rgba(34,211,238,0.55)]" />
                      </div>
                    );
                  }
                  if (it.kind === "zg") {
                    return (
                      <div
                        key="zg"
                        className="relative flex h-5 items-center justify-center"
                      >
                        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-amber-400/50" />
                        <span className="relative z-10 rounded bg-[#090d16] px-2 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          Zero gamma · {fmtLevel(it.price)}
                        </span>
                      </div>
                    );
                  }
                  const w = it.wall;
                  const pos = w.net >= 0;
                  return (
                    <div
                      key={`w${i}`}
                      title={`${fmtLevel(w.strike)} · net ${money(w.net)}`}
                      className={`flex items-center gap-3 rounded-lg px-2.5 py-1.5 ${
                        w.strongest
                          ? "border border-white/[0.09] bg-white/[0.035]"
                          : "border border-transparent"
                      }`}
                    >
                      <span className="w-[64px] text-[13px] tabular-nums text-slate-300">
                        {fmtLevel(w.strike)}
                      </span>
                      <div className="h-[9px] flex-1 overflow-hidden rounded-full bg-[#05070c]">
                        <div
                          className="h-full rounded-full transition-[width] duration-700 ease-out"
                          style={{
                            width: `${Math.max(3, w.magnitude * 100)}%`,
                            background: pos
                              ? "linear-gradient(90deg,#3ddc97,#1f7a5a)"
                              : "linear-gradient(90deg,#ee6a78,#8a3641)",
                          }}
                        />
                      </div>
                      <span
                        className={`w-[68px] text-right text-[13px] font-semibold tabular-nums ${
                          pos ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {money(w.net)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* FLOW */}
            <Card title="Flow — where gamma is changing">
              <div
                className={`inline-flex w-fit items-center gap-2 rounded-xl border px-4 py-2 text-xl font-bold tracking-wide ${
                  FLOW_STYLE[model.flow.signal].cls
                }`}
              >
                {FLOW_STYLE[model.flow.signal].icon}
                {FLOW_STYLE[model.flow.signal].label}
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
                {model.flow.headline}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {FLOW_MEANING[model.flow.signal]} Each row below is the strike
                with the biggest gamma change in that time window.{" "}
                <span className="text-emerald-400">+</span> = gamma rising,{" "}
                <span className="text-rose-400">−</span> = gamma falling.
              </p>

              <div className="mt-auto space-y-2.5 pt-5">
                {model.flow.rows.length === 0 && (
                  <div className="text-sm text-slate-500">
                    No lookback delta available yet.
                  </div>
                )}
                {model.flow.rows.map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center gap-3 text-[13px]"
                  >
                    <span className="w-9 text-slate-400">{r.label}</span>
                    <span className="w-[58px] font-semibold tabular-nums text-slate-100">
                      {fmtLevel(r.strike)}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#05070c]">
                      <div
                        className="h-full rounded-full transition-[width] duration-700 ease-out"
                        style={{
                          width: `${Math.max(2, r.magnitude * 100)}%`,
                          background:
                            r.value >= 0
                              ? "linear-gradient(90deg,#1f7a5a,#3ddc97)"
                              : "linear-gradient(90deg,#8a3641,#ee6a78)",
                        }}
                      />
                    </div>
                    <span
                      className={`w-[64px] text-right font-semibold tabular-nums ${
                        r.value >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {r.value >= 0 ? "+" : "−"}
                      {formatCompactNumber(Math.abs(r.value))}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Scenario playbook strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCENARIOS.map((sc) => {
            const active = model?.scenario === sc.id;
            return (
              <div
                key={sc.id}
                className={`relative overflow-hidden rounded-xl border px-4 py-3.5 transition ${
                  active
                    ? "border-emerald-500/45 bg-[#0d3a2e] text-white"
                    : "border-white/[0.07] bg-[#090d16] text-slate-400"
                }`}
              >
                <div
                  className={`text-[15px] font-semibold ${
                    active ? "text-white" : "text-slate-300"
                  }`}
                >
                  {sc.title}
                </div>
                <div
                  className={`mt-0.5 text-[13px] ${
                    active ? "text-slate-100" : "text-slate-500"
                  }`}
                >
                  {sc.sub}
                </div>
                {active && model && (
                  <div
                    className="absolute bottom-0 left-0 h-[3px] bg-emerald-300/80"
                    style={{
                      width: `${CONVICTION_PCT[model.regime.conviction]}%`,
                    }}
                    title={`${model.regime.conviction} conviction`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Playbook & Warnings: deterministic read, read last */}
        {playbook && (
          <div className="mt-4">
            <PlaybookSection playbook={playbook} />
          </div>
        )}
        <details className="mt-4 rounded-2xl border border-white/[0.08] bg-[#090d16] px-5 py-4 text-sm text-slate-300">
          <summary className="cursor-pointer text-sm font-semibold text-white">
            How this page is calculated
          </summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-slate-400">
            <li>
              <strong className="text-slate-200">Regime:</strong> price above the
              flip line is POSITIVE, below is NEGATIVE. Within{" "}
              {RULES.neutralPct * 100}% of the line it is NEUTRAL.
            </li>
            <li>
              <strong className="text-slate-200">Conviction:</strong> HIGH when
              price is {RULES.highPct * 100}% or more from the flip line, MEDIUM
              from {RULES.mediumPct * 100}%, otherwise LOW. This is a simple
              distance rule, not a probability.
            </li>
            <li>
              <strong className="text-slate-200">Walls:</strong> the{" "}
              {RULES.maxWalls} strikes with the largest net gamma within{" "}
              {RULES.wallRangePct * 100}% of price, ranked by{" "}
              {model?.wallBasis ?? "volume"}.
            </li>
            <li>
              <strong className="text-slate-200">Flow:</strong> the strike with
              the biggest change in gamma over the last 1, 5, 10, 15 and 30
              minutes. Rising gamma near price is shown as PIN, RISING ABOVE or
              RISING BELOW. If gamma is mostly falling it shows FALLING.
            </li>
            <li>
              <strong className="text-slate-200">Steady labels:</strong> numbers
              update live, but words such as the regime, the flow signal and the
              highlighted scenario switch only after a new reading has held for{" "}
              {HOLD_MS / 1000} seconds, so they do not flip every second.
            </li>
            <li>
              <strong className="text-slate-200">Playbook lines</strong> (Bias,
              Favor, Avoid) are general rules for each regime. The levels in
              Targets and the distances are calculated from the numbers above.
            </li>
          </ul>
        </details>
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "pos" | "neg";
}) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
        {label}
      </div>
      <div
        className={`mt-1 text-[24px] font-bold leading-none tabular-nums ${
          tone === "neg" ? "text-rose-300" : "text-slate-50"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

type GuideTab = "overview" | "regime" | "walls_flow" | "playbook";

function MonitorGuide({
  onClose,
  category,
  example,
}: {
  onClose: () => void;
  category: GexCategory;
  example: {
    sym: string;
    spot: string;
    zg: string;
    delta: string;
    cw: string;
    pw: string;
    state: RegimeState;
    conviction: Conviction;
    flow: FlowSignal;
    scenario: ScenarioId;
  } | null;
}) {
  const [tab, setTab] = useState<GuideTab>("overview");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const tabs: { id: GuideTab; label: string }[] = [
    { id: "overview", label: "1. 10-Sec Routine" },
    { id: "regime", label: "2. Regime & Conviction" },
    { id: "walls_flow", label: "3. Walls & Flow" },
    { id: "playbook", label: "4. Playbook Rules" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gexzora Glimpz Guide"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="my-6 w-full max-w-3xl rounded-2xl border border-white/15 bg-[#090d16] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Gexzora Glimpz Official Guide</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">
              How to Read Regime, Walls &amp; Live Flow at a Glance
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Tab Bar */}
        <div className="mb-5 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1 font-mono text-xs">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === t.id
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="space-y-4 text-sm leading-relaxed text-slate-300">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
              <strong className="text-white">Why this page exists:</strong>{" "}
              Instead of reading raw option chains, Gexzora Glimpz converts
              dealer gamma positioning into three answers that refresh as new data{" "}
              arrives: (1) is today
              calm or fast, (2) where are the magnetic walls, and (3) where gamma is
              rising or falling right now.
            </div>

            {example && (
              <div className="rounded-xl border-l-2 border-sky-400 bg-sky-400/[0.07] px-4 py-3 text-sky-100">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-sky-300">
                  Live Example ({example.sym} · {category.toUpperCase()})
                </div>
                Spot is <strong>{example.spot}</strong> vs Zero Gamma{" "}
                <strong>{example.zg}</strong> (Δ {example.delta} pts) →{" "}
                <strong>{example.state}</strong> regime with{" "}
                <strong>{example.conviction}</strong> conviction. Strongest positive-gamma
                level (ceiling) is <strong>{example.cw}</strong>, strongest negative-gamma level is{" "}
                <strong>{example.pw}</strong>, and the Flow signal is{" "}
                <strong>{example.flow}</strong>.
              </div>
            )}

            <div className="rounded-xl border border-white/[0.08] p-4">
              <h3 className="mb-2 text-sm font-semibold text-white">
                The 10-Second Pre-Trade Checklist
              </h3>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Check the <strong className="text-white">Regime</strong>{" "}
                  badge: <span className="text-emerald-300">POSITIVE</span>{" "}
                  means fade extremes;{" "}
                  <span className="text-rose-300">NEGATIVE</span> means trade
                  momentum breakouts.
                </li>
                <li>
                  Check <strong className="text-white">Conviction</strong>: only
                  lean heavily when conviction is{" "}
                  <span className="text-emerald-300">HIGH</span> or{" "}
                  <span className="text-amber-300">MEDIUM</span>.
                </li>
                <li>
                  Find the nearest boxed <strong className="text-white">Walls</strong>{" "}
                  above &amp; below the cyan Spot line — that is your expected
                  intraday battleground.
                </li>
                <li>
                  Confirm <strong className="text-white">Flow</strong> (PIN vs
                  RISING ABOVE / BELOW / FALLING) and follow the highlighted Playbook card.
                </li>
              </ol>
            </div>
          </div>
        )}

        {tab === "regime" && (
          <div className="grid gap-4 text-sm leading-relaxed text-slate-300 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-4">
              <h3 className="font-bold text-emerald-300">
                POSITIVE GAMMA (Spot &gt; Zero Gamma)
              </h3>
              <p className="mt-1.5">
                Dealers are long gamma: they automatically{" "}
                <strong className="text-white">sell into rallies</strong> and{" "}
                <strong className="text-white">buy dips</strong> to stay hedged.
                Volatility shrinks and price tends to bounce between Major Walls.
              </p>
            </div>
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.05] p-4">
              <h3 className="font-bold text-rose-300">
                NEGATIVE GAMMA (Spot &lt; Zero Gamma)
              </h3>
              <p className="mt-1.5">
                Dealers are short gamma: they must{" "}
                <strong className="text-white">buy highs and sell lows</strong>{" "}
                into moves, amplifying speed and trend extensions. Avoid blindly
                fading strong directional drives.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 md:col-span-2">
              <h3 className="font-bold text-white">
                Zero Gamma Flip, Δ vs ZG &amp; Conviction
              </h3>
              <p className="mt-1.5">
                <strong className="text-amber-300">Zero Gamma</strong> is the
                tipping line. <strong className="text-white">Δ vs ZG</strong>{" "}
                measures how many points spot sits from flipping regimes:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-300">
                <li>
                  <strong className="text-emerald-300">HIGH conviction:</strong>{" "}
                  Spot is 0.4% or more away from Zero Gamma. Regime behavior is usually clearer.
                </li>
                <li>
                  <strong className="text-amber-300">MEDIUM conviction:</strong>{" "}
                  Between 0.15% and 0.4% away. Watch walls closely.
                </li>
                <li>
                  <strong className="text-slate-300">LOW / NEUTRAL:</strong>{" "}
                  Under 0.15% away is LOW. Under 0.1% is NEUTRAL, price is on the
                  flip line and the page says wait. These cut-offs are simple
                  distance rules, not probabilities.
                </li>
              </ul>
            </div>
          </div>
        )}

        {tab === "walls_flow" && (
          <div className="grid gap-4 text-sm leading-relaxed text-slate-300 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="font-bold text-white">Reading the Walls Ladder</h3>
              <ul className="mt-2 space-y-2 text-xs">
                <li>
                  <span className="font-semibold text-emerald-300">
                    Green Bars (+GEX):
                  </span>{" "}
                  Call-heavy strikes that act as magnets and upside speed bumps.
                </li>
                <li>
                  <span className="font-semibold text-rose-300">
                    Red Bars (-GEX):
                  </span>{" "}
                  Put-heavy strikes where hedging accelerates downward/breakout
                  moves if breached.
                </li>
                <li>
                  <span className="font-semibold text-cyan-300">
                    Cyan Line &amp; Badge:
                  </span>{" "}
                  Live Spot (or Futures-converted level when{" "}
                  <code>Conv</code> is enabled).
                </li>
                <li>
                  <span className="font-semibold text-amber-300">
                    Dashed Amber Line:
                  </span>{" "}
                  Exact Zero Gamma Flip level.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="font-bold text-white">
                Flow signals (biggest gamma change, last 1–30 min)
              </h3>
              <ul className="mt-2 space-y-2 text-xs">
                <li>
                  <strong className="text-amber-300">PIN:</strong> Gamma is
                  rising right near Spot, so price tends to get pulled toward
                  that level.
                </li>
                <li>
                  <strong className="text-emerald-300">RISING ABOVE:</strong>{" "}
                  Gamma is rising at a strike above Spot. That level is getting
                  stronger and can act as a ceiling or target.
                </li>
                <li>
                  <strong className="text-emerald-300">RISING BELOW:</strong>{" "}
                  Gamma is rising at a strike below Spot. That level is getting
                  stronger and can act as a floor.
                </li>
                <li>
                  <strong className="text-amber-300">FALLING:</strong> Gamma is
                  mostly falling near that strike, so the level is weakening.
                </li>
                <li>
                  <strong className="text-slate-300">QUIET:</strong> Little
                  change in gamma over the last 30 minutes.
                </li>
              </ul>
            </div>
          </div>
        )}

        {tab === "playbook" && (
          <div className="space-y-4 text-sm leading-relaxed text-slate-300">
            <div className="grid gap-3 md:grid-cols-2">
              {SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  className={`rounded-xl border p-3.5 ${
                    example?.scenario === sc.id
                      ? "border-emerald-400/50 bg-emerald-500/10"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{sc.title}</span>
                    {example?.scenario === sc.id && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        ACTIVE NOW
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{sc.sub}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
              <strong className="text-white">
                0DTE vs 1DTE vs Full &amp; Futures Conversion:
              </strong>{" "}
              <strong className="text-sky-300">0DTE</strong> uses options that
              expire today, <strong className="text-sky-300">1DTE</strong> uses
              tomorrow&apos;s expiry, and{" "}
              <strong className="text-sky-300">Full</strong> includes every
              expiry, which shows longer-term walls. Click <strong className="text-cyan-300">Conv</strong> in the
              top bar to translate SPX/QQQ cash levels directly to ES/NQ futures.
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
          <span>Press Esc or click outside to close</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:brightness-110"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
