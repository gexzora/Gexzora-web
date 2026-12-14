"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlignLeft,
  ArrowRight,
  BarChart2,
  Check,
  Copy,
  Download,
  Flame,
  Grid,
  Layers,
  Monitor,
  Radar,
  ShieldCheck,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  FeatureFlags,
  GexTerminalPayload,
  IndicatorReleaseConfig,
} from "@/lib/types";
import GexzoraBrand from "./GexzoraBrand";
import { ThemeToggleButton } from "./ThemeProvider";
import { ScrollProgressBeam, SpotlightCard } from "./MotionPrimitives";

type PlatformFilter = "all" | "nt8" | "atas";

export default function IndicatorsHub() {
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [symbol, setSymbol] = useState<"SPX" | "NDX">("SPX");
  const [payload, setPayload] = useState<GexTerminalPayload | null>(null);
  const [features, setFeatures] = useState<FeatureFlags | null>(null);
  const [release, setRelease] = useState<IndicatorReleaseConfig>({
    nt8Version: "v2.4.0",
    atasVersion: "v2.1.2",
    nt8DownloadUrl: "",
    atasDownloadUrl: "",
  });
  const [copied, setCopied] = useState<"csv" | "url" | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cfgRes, gexRes] = await Promise.all([
          fetch("/api/public/config", { cache: "no-store" }),
          fetch(`/api/gex?ticker=${symbol}&pkg=classic&category=zero`, {
            cache: "no-store",
          }),
        ]);
        if (!active) return;
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          setFeatures(cfg.features || null);
          if (cfg.indicators) setRelease(cfg.indicators);
        }
        if (gexRes.ok) {
          const g = await gexRes.json();
          setPayload(g.payload || null);
        }
      } catch {
        // Ignore transient network errors
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [symbol]);

  const futuresSymbol =
    payload?.futures?.futuresSymbol || (symbol === "SPX" ? "ES" : "NQ");
  const basis = payload?.futures?.basis ?? (symbol === "SPX" ? 14.25 : 62.5);
  const fSpot = payload ? (payload.spot + basis).toFixed(2) : "6056.75";
  const fCall = payload
    ? (payload.majors.callWall + basis).toFixed(2)
    : "6079.25";
  const fZero = payload
    ? (payload.majors.zeroGamma + basis).toFixed(2)
    : "6046.75";
  const fPut = payload
    ? (payload.majors.putWall + basis).toFixed(2)
    : "6029.25";

  const csvString = `Symbol,CallWall,ZeroGamma,PutWall,Basis,Source\n${futuresSymbol},${fCall},${fZero},${fPut},${basis},${payload?.source || "DEMO"}`;

  const copyCsv = () => {
    navigator.clipboard.writeText(csvString);
    setCopied("csv");
    setTimeout(() => setCopied(null), 1800);
  };

  const copyFeedUrl = () => {
    const url = `${window.location.origin}/api/gex?ticker=${symbol}&pkg=classic&category=zero`;
    navigator.clipboard.writeText(url);
    setCopied("url");
    setTimeout(() => setCopied(null), 1800);
  };

  const downloadCsv = () => {
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gexzora-${futuresSymbol.toLowerCase()}-levels.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const gexIndicators = [
    {
      id: "walls",
      platforms: ["nt8", "atas"],
      icon: Layers,
      badge: "NT8 + ATAS",
      title: "GEXZORA Dealer Walls",
      desc: "Plots Call Wall, Put Wall, and Zero Gamma Flip horizontal lines directly on ES, NQ, and GC charts with live basis conversion.",
      specs: [
        "Built-in options proxy (no separate OPRA feed)",
        "Supports 0DTE, Weekly & Full Chain",
        "Custom colors & proximity alerts",
      ],
    },
    {
      id: "cloud",
      platforms: ["nt8", "atas"],
      icon: Zap,
      badge: "NT8 + ATAS",
      title: "Gamma Liquidity Cloud",
      desc: "Highlights high-gamma strike zones as translucent support/resistance bands directly behind candles and footprint bars.",
      specs: [
        "Top positive & negative GEX strike clusters",
        "OI Backdrop vs. Volume intensity",
        "Zero-clutter chart rendering",
      ],
    },
    {
      id: "velocity",
      platforms: ["nt8", "atas"],
      icon: Activity,
      badge: "NT8 + ATAS",
      title: "Flow Velocity Oscillator",
      desc: "Sub-panel histogram tracking minute-by-minute dealer hedging pressure directly under your futures price bars.",
      specs: [
        "Impulse histogram + cumulative Net γ line",
        "Zero-line inflection markers",
        "Lightweight multi-chart performance",
      ],
    },
  ].filter((m) => platform === "all" || m.platforms.includes(platform));

  const orderflowIndicators = [
    {
      id: "footprint",
      platforms: ["nt8", "atas"],
      icon: Grid,
      badge: "NT8 + ATAS",
      title: "GEXZORA Footprint Pro",
      desc: "Bid × Ask cluster candles with diagonal imbalance ratios, stacked buy/sell absorption zones, bar delta, and unfinished auctions.",
      specs: [
        "Diagonal & Horizontal Imbalance % thresholds",
        "Stacked Imbalance S/R ray projections",
        "Bar Delta, Max Delta & CVD footer",
      ],
    },
    {
      id: "bigtrades",
      platforms: ["nt8", "atas"],
      icon: Flame,
      badge: "NT8 + ATAS",
      title: "Big Trades & Icebergs",
      desc: "Visualizes institutional market sweeps, block prints, and hidden iceberg reloads as scaled bubbles directly on price.",
      specs: [
        "Minimum lot threshold filtering",
        "Aggressive Buy vs. Sell sweep coloring",
        "Iceberg reload audio & chart markers",
      ],
    },
    {
      id: "volume-profile",
      platforms: ["nt8", "atas"],
      icon: AlignLeft,
      badge: "NT8 + ATAS",
      title: "Volume Profile (VPOC / VAH / VAL)",
      desc: "Session, Composite, ETH/RTH, and Visible-Range Volume Profiles highlighting HVN/LVN nodes and developing POC.",
      specs: [
        "Developing POC, VAH & VAL lines",
        "Naked POC (nPOC) magnet extensions",
        "Bid/Ask delta-split profile mode",
      ],
    },
    {
      id: "market-profile",
      platforms: ["nt8", "atas"],
      icon: BarChart2,
      badge: "NT8 + ATAS",
      title: "Market Profile (TPO Letters)",
      desc: "Classic 30-minute TPO auction profile with Initial Balance (IB High/Low), Single Prints, Poor Highs/Lows, and Value Area shifts.",
      specs: [
        "Color-coded TPO letter periods (A–N)",
        "Single Print & IB extensions",
        "Aligns directly with Zero Gamma Flip",
      ],
    },
    {
      id: "heatmap",
      platforms: ["nt8", "atas"],
      icon: Radar,
      badge: "ATAS + NT8",
      title: "DOM Liquidity Heatmap",
      desc: "Level-2 resting depth heatmap revealing limit-order pulling, spoofing, and bid/ask absorption right at Call & Put Walls.",
      specs: [
        "Historical resting liquidity trail",
        "Liquidity wall intensity scaling",
        "Absorption flashes at GEX walls",
      ],
    },
    {
      id: "cvd-vwap",
      platforms: ["nt8", "atas"],
      icon: TrendingUp,
      badge: "NT8 + ATAS",
      title: "Cumulative Delta & Anchored VWAP",
      desc: "Track aggressive market-order divergence against price alongside VWAP bands anchored to session open or Zero Gamma.",
      specs: [
        "Session & Rolling Cumulative Delta (CVD)",
        "Auto-anchored VWAP standard deviations",
        "CVD vs. Price divergence alerts",
      ],
    },
  ].filter((m) => platform === "all" || m.platforms.includes(platform));

  const nt8Enabled = features?.nt8Indicator ?? true;
  const atasEnabled = features?.atasIndicator ?? true;
  const orderflowEnabled = features?.orderflowSuite ?? true;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-55" />

      {/* Clean Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#04060b]/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/">
            <GexzoraBrand subtitle="NT8 & ATAS SUITE" />
          </Link>

          <nav className="hidden items-center gap-6 font-mono text-[11px] tracking-wider text-slate-400 md:flex">
            <Link href="/" className="hover:text-white">
              HOME
            </Link>
            <Link href="/classic" className="hover:text-white">
              WEB TERMINAL
            </Link>
            <Link href="/monitor" className="text-amber-300 hover:text-white">
              SESSION MONITOR
            </Link>
            <a href="#gex-addons" className="hover:text-white">
              GAMMA ADD-ONS
            </a>
            <a href="#orderflow-addons" className="hover:text-white">
              ORDERFLOW
            </a>
            <a href="#bridge" className="hover:text-white">
              ES/NQ BRIDGE
            </a>
          </nav>

          <div className="flex items-center gap-2 font-mono text-xs">
            <ThemeToggleButton />
            <Link
              href="/admin"
              className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300 hover:text-white"
            >
              ADMIN
            </Link>
            <Link
              href="/classic"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-3.5 py-1.5 font-bold text-white shadow-[0_0_20px_rgba(29,155,240,0.3)] hover:brightness-110"
            >
              WEB TERMINAL
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-16 px-4 py-12">
        {/* Clean Intro + Platform Switcher */}
        <section className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.08] pb-10 lg:flex-row lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300">
              <Monitor className="h-3.5 w-3.5" />
              DESKTOP INDICATORS • NINJATRADER 8 & ATAS
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-chrome sm:text-5xl">
              Gamma Levels + Full{" "}
              <span className="text-chrome-blue">Orderflow Suite.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Ready-to-use add-ons for <strong className="text-white">NinjaTrader 8</strong> and <strong className="text-white">ATAS</strong> with no sign-in required: plot exact Ceiling, Floor & Flip lines on ES/NQ charts alongside Footprint, Big Trades, Volume Profile, Market Profile & DOM Heatmaps.
            </p>
          </motion.div>

          {/* Platform Toggle */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Filter by Desktop Platform
            </span>
            <div className="inline-flex rounded-xl border border-white/10 bg-[#070a10] p-1 font-mono text-xs">
              {(
                [
                  { id: "all", label: "ALL PLATFORMS" },
                  { id: "nt8", label: "NINJATRADER 8" },
                  { id: "atas", label: "ATAS" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setPlatform(tab.id)}
                  className={`relative px-4 py-2 transition-colors ${
                    platform === tab.id
                      ? "font-bold text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {platform === tab.id && (
                    <motion.div
                      layoutId="indicatorPlatTab"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-lg border border-sky-500/40 bg-[#1d9bf0]/20"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* BAND A: GAMMA & OPTIONS POSITIONING ADD-ONS */}
        <section id="gex-addons" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-sky-400">
                Suite 01 • Options Positioning
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-chrome sm:text-3xl">
                Gamma & Hedging Indicators ({gexIndicators.length})
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Built-in GEXZORA Options Feed • Zero Extra Data Cost
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {gexIndicators.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <SpotlightCard key={mod.id} delay={idx * 0.05} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                      {mod.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {mod.desc}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3 font-mono text-[11px] text-slate-300">
                    {mod.specs.map((sp) => (
                      <li key={sp} className="flex items-center gap-2">
                        <Check className="h-3 w-3 shrink-0 text-sky-400" />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* BAND B: INSTITUTIONAL ORDERFLOW SUITE */}
        <section id="orderflow-addons" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                Suite 02 • Futures Execution
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-chrome sm:text-3xl">
                Orderflow Indicator Suite ({orderflowIndicators.length})
              </h2>
            </div>
            <span
              className={`rounded-full border px-3 py-0.5 font-mono text-[10px] font-bold ${
                orderflowEnabled
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-300"
              }`}
            >
              ORDERFLOW SUITE: {orderflowEnabled ? "ACTIVE" : "PAUSED IN ADMIN"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {orderflowIndicators.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <SpotlightCard key={mod.id} delay={idx * 0.04} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      {mod.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {mod.desc}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3 font-mono text-[11px] text-slate-300">
                    {mod.specs.map((sp) => (
                      <li key={sp} className="flex items-center gap-2">
                        <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* BAND C: LIVE FUTURES BRIDGE + EXECUTION CONFLUENCE SIDE-BY-SIDE */}
        <section id="bridge" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 6 Cols: Live Futures Bridge */}
          <div className="rounded-2xl border border-white/15 bg-[#070a10]/95 p-6 font-mono shadow-2xl backdrop-blur-xl lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <div className="text-xs font-bold text-white">
                  LIVE ES / NQ FUTURES BRIDGE ({futuresSymbol})
                </div>
                <div className="text-[10px] text-slate-500">
                  Export directly to NT8 & ATAS • Basis {basis >= 0 ? "+" : ""}
                  {basis}
                </div>
              </div>

              <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px]">
                {(["SPX", "NDX"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSymbol(s)}
                    className={`rounded-md px-3 py-1 font-semibold ${
                      symbol === s
                        ? "bg-[#1d9bf0]/25 text-sky-300"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {s === "SPX" ? "ES (SPX)" : "NQ (NDX)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-4">
              <div className="rounded-xl border border-white/[0.07] bg-black/45 p-3">
                <div className="text-[9px] text-slate-500">{futuresSymbol} PRICE</div>
                <div className="mt-1 text-base font-bold text-amber-300">
                  {fSpot}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3">
                <div className="text-[9px] text-emerald-300/80">TOP CEILING</div>
                <div className="mt-1 text-base font-bold text-emerald-400">
                  {fCall}
                </div>
              </div>
              <div className="rounded-xl border border-sky-500/25 bg-sky-500/[0.05] p-3">
                <div className="text-[9px] text-sky-300/80">FLIP LINE (0γ)</div>
                <div className="mt-1 text-base font-bold text-sky-300">
                  {fZero}
                </div>
              </div>
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.05] p-3">
                <div className="text-[9px] text-rose-300/80">BOTTOM FLOOR</div>
                <div className="mt-1 text-base font-bold text-rose-400">
                  {fPut}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
              <button
                onClick={copyCsv}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 font-semibold text-white hover:bg-white/[0.08]"
              >
                {copied === "csv" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-sky-400" />
                )}
                {copied === "csv" ? "COPIED CSV" : "COPY CSV"}
              </button>
              <button
                onClick={downloadCsv}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-500/40 bg-[#1d9bf0]/20 px-3 py-2.5 font-semibold text-sky-200 hover:bg-[#1d9bf0]/30"
              >
                <Download className="h-3.5 w-3.5" />
                DOWNLOAD .CSV
              </button>
              <button
                onClick={copyFeedUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-slate-300 hover:text-white"
              >
                {copied === "url" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Terminal className="h-3.5 w-3.5" />
                )}
                {copied === "url" ? "COPIED URL" : "API URL"}
              </button>
            </div>
          </div>

          {/* Right 6 Cols: Chart Confluence Workflow */}
          <div className="rounded-2xl border border-white/10 bg-[#06080e]/95 p-6 backdrop-blur-xl lg:col-span-6">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
              Execution Confluence Playbook
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Combining Gamma Walls with Orderflow
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/25 bg-black/45 p-3.5">
                <div className="font-mono text-[10px] text-emerald-400">
                  01. GAMMA WALL
                </div>
                <div className="mt-1 text-xs font-bold text-white">
                  Price Tests {fCall}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Dealer long-gamma hedging creates overhead supply at the Call Wall.
                </p>
              </div>
              <div className="rounded-xl border border-sky-500/25 bg-black/45 p-3.5">
                <div className="font-mono text-[10px] text-sky-400">
                  02. VOLUME & TPO
                </div>
                <div className="mt-1 text-xs font-bold text-white">
                  VAH / Poor High Match
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Volume Profile VAH & TPO Poor High confirm auction exhaustion.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-black/45 p-3.5">
                <div className="font-mono text-[10px] text-amber-300">
                  03. BIG TRADES & DOM
                </div>
                <div className="mt-1 text-xs font-bold text-white">
                  Passive Absorption
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Big Trades prints trapped buyers hitting iceberg offers on the DOM heatmap.
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/25 bg-black/45 p-3.5">
                <div className="font-mono text-[10px] text-rose-400">
                  04. FOOTPRINT TRIGGER
                </div>
                <div className="mt-1 text-xs font-bold text-white">
                  Delta Flip Entry
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Stacked sell imbalances + negative Flow Velocity confirm entry.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BAND D: CLEAN 3-STEP INSTALL GUIDES */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard className="p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <div className="font-mono text-[10px] font-bold text-sky-400">
                  PLATFORM 01 • {release.nt8Version}
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  NinjaTrader 8 Installation
                </h3>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                  nt8Enabled
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                }`}
              >
                {nt8Enabled ? "ACTIVE" : "PAUSED IN ADMIN"}
              </span>
            </div>

            <ol className="mt-5 space-y-3 text-xs text-slate-300">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  1
                </span>
                <div>
                  <strong className="text-white">Download Starter Add-On:</strong>{" "}
                  Grab <code className="text-sky-300">GexzoraDealerWalls.cs</code> ({release.nt8Version}).
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  2
                </span>
                <div>
                  <strong className="text-white">Import / Compile NinjaScript:</strong>{" "}
                  Place in <code className="text-slate-200">Documents\NinjaTrader 8\bin\Custom\Indicators\</code> and compile (<code className="text-slate-200">F5</code>).
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  3
                </span>
                <div>
                  <strong className="text-white">Apply to ES / NQ Chart:</strong>{" "}
                  Levels stream directly from your GEXZORA backend proxy.
                </div>
              </li>
            </ol>

            <a
              href="/api/indicators/download?platform=nt8"
              download="GexzoraDealerWalls.cs"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-[#1d9bf0]/15 py-2.5 font-mono text-xs font-bold text-sky-200 hover:bg-[#1d9bf0]/25"
            >
              <Download className="h-3.5 w-3.5" />
              DOWNLOAD GexzoraDealerWalls.cs
            </a>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <div className="font-mono text-[10px] font-bold text-sky-400">
                  PLATFORM 02 • {release.atasVersion}
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  ATAS Orderflow Installation
                </h3>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                  atasEnabled
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                }`}
              >
                {atasEnabled ? "ACTIVE" : "PAUSED IN ADMIN"}
              </span>
            </div>

            <ol className="mt-5 space-y-3 text-xs text-slate-300">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  1
                </span>
                <div>
                  <strong className="text-white">Download Starter Source:</strong>{" "}
                  Grab <code className="text-sky-300">GexzoraAtasLevels.cs</code> ({release.atasVersion}).
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  2
                </span>
                <div>
                  <strong className="text-white">Build Custom Assembly:</strong>{" "}
                  Compile against <code className="text-slate-200">ATAS.Indicators.dll</code> into <code className="text-slate-200">Documents\ATAS\Indicators\</code>.
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[11px] font-bold text-sky-300">
                  3
                </span>
                <div>
                  <strong className="text-white">Attach to Cluster / TPO Chart:</strong>{" "}
                  Press <code className="text-slate-200">Ctrl+I</code> and overlay Call/Put Walls over Footprint & DOM Heatmaps.
                </div>
              </li>
            </ol>

            <a
              href="/api/indicators/download?platform=atas"
              download="GexzoraAtasLevels.cs"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2.5 font-mono text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              DOWNLOAD GexzoraAtasLevels.cs
            </a>
          </SpotlightCard>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.07] bg-[#030407] py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
          <GexzoraBrand subtitle="GEX + ORDERFLOW SUITE" />
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Core Walls, Dealer Pulse, Flow Velocity + NT8 & ATAS Orderflow Suite.
            </span>
          </div>
          <div className="flex gap-5 font-mono text-xs text-slate-400">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <Link href="/classic" className="hover:text-white">
              Web Terminal
            </Link>
            <Link href="/monitor" className="hover:text-white">
              Session Monitor
            </Link>
            <Link href="/admin" className="hover:text-white">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
