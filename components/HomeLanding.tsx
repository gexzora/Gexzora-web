"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlignLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  Cpu,
  Flame,
  Gauge,
  Grid,
  Layers,
  Lock,
  Monitor,
  Radar,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Waves,
} from "lucide-react";
import type { GexTerminalPayload, PlanConfig } from "@/lib/types";
import GexzoraBrand from "./GexzoraBrand";
import { ThemeToggleButton } from "./ThemeProvider";
import { formatCompactNumber } from "./StrikeProfileChart";
import type { RadarTickerItem } from "./MultiTickerGrid";
import { ScrollProgressBeam, SpotlightCard } from "./MotionPrimitives";
import HeroMotionPoster from "./HeroMotionPoster";
import ShowcaseMotionStage from "./ShowcaseMotionStage";

interface PublicConfigResponse {
  dataMode: "AUTO" | "LIVE" | "DEMO";
  hasApiKey: boolean;
  plans: PlanConfig[];
}

export default function HomeLanding() {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [publicCfg, setPublicCfg] = useState<PublicConfigResponse | null>(null);
  const [spxData, setSpxData] = useState<GexTerminalPayload | null>(null);
  const [radar, setRadar] = useState<RadarTickerItem[]>([]);
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);

  const handlePlanSelect = async (planId: string, price: number) => {
    if (price === 0) {
      window.location.href = "/classic";
      return;
    }
    setCheckoutPlan(planId);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, billing }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setCheckoutPlan(null);
    }
  };

  useEffect(() => {
    let active = true;
    async function loadPreview() {
      try {
        const [cfgRes, gexRes, radRes] = await Promise.all([
          fetch("/api/public/config", { cache: "no-store" }),
          fetch("/api/gex?ticker=SPX&pkg=classic&category=zero", {
            cache: "no-store",
          }),
          fetch("/api/gex/radar?pkg=classic&category=zero", {
            cache: "no-store",
          }),
        ]);
        if (!active) return;
        if (cfgRes.ok) setPublicCfg(await cfgRes.json());
        if (gexRes.ok) {
          const g = await gexRes.json();
          setSpxData(g.payload || null);
        }
        if (radRes.ok) {
          const r = await radRes.json();
          setRadar(r.items || []);
        }
      } catch {
        // Ignore transient network errors on initial preview
      }
    }
    loadPreview();
    return () => {
      active = false;
    };
  }, []);

  const defaultPlans: PlanConfig[] = [
    {
      id: "free",
      name: "Free / Delayed",
      priceMonthly: 0,
      delaySeconds: 900,
      maxConcurrentSessions: 1,
      allowedMetrics: ["classicGex", "maxChange"],
      allowedTickers: ["SPY", "QQQ"],
    },
    {
      id: "core",
      name: "GEX Core",
      priceMonthly: 49,
      delaySeconds: 3,
      maxConcurrentSessions: 2,
      allowedMetrics: ["classicGex", "stateGex", "maxChange", "intradayFlow"],
      allowedTickers: ["*"],
    },
    {
      id: "pro",
      name: "Pro Greeks + Futures",
      priceMonthly: 129,
      delaySeconds: 0,
      maxConcurrentSessions: 4,
      allowedMetrics: [
        "classicGex",
        "stateGex",
        "dex",
        "vanna",
        "charm",
        "maxChange",
        "intradayFlow",
        "futuresConversion",
        "aiSummary",
        "alerts",
      ],
      allowedTickers: ["*"],
    },
  ];

  const plans = publicCfg?.plans?.length ? publicCfg.plans : defaultPlans;

  const comparisonRows = [
    {
      feature: "Feed Latency",
      free: "15m Delayed / Demo",
      core: "Real-Time (3s)",
      pro: "Ultra-Low Latency (Live)",
    },
    {
      feature: "Core Walls Engine (OI & Vol)",
      free: "0DTE Only",
      core: "Full Suite + Candles",
      pro: "Full Suite + ES/NQ Overlay",
    },
    {
      feature: "Dealer Pulse Engine (GEX, DEX, Vanna, Charm)",
      free: "—",
      core: "Gamma + DEX",
      pro: "Full 4-Greek Heat Matrix",
    },
    {
      feature: "Flow Velocity Engine (Agg DEX + Impulse)",
      free: "—",
      core: "Included",
      pro: "Full Velocity + Hotspots",
    },
    {
      feature: "Futures Basis (SPX→ES, NDX→NQ)",
      free: "—",
      core: "—",
      pro: "Live Basis + Overlay",
    },
    {
      feature: "NinjaTrader 8 & ATAS Gamma Add-Ons",
      free: "—",
      core: "CSV Level Export",
      pro: "Live Streaming Suite",
    },
    {
      feature: "Orderflow Suite (Footprint, Big Trades, Profiles)",
      free: "—",
      core: "—",
      pro: "Full NT8 + ATAS Suite",
    },
    {
      feature: "TradingView PineScript v5 Export",
      free: "—",
      core: "Included",
      pro: "Included + Futures",
    },
    {
      feature: "Concurrent Active Devices",
      free: "1 Device",
      core: "2 Devices",
      pro: "4 Devices",
    },
  ];

  const faqs = [
    {
      q: "What do Core Walls, Dealer Pulse, and Flow Velocity show?",
      a: "Core Walls shows today's key price Ceiling (Call Wall), Floor (Put Wall), and Calm/Volatile Flip Line. Dealer Pulse reveals whether big traders are bullish or bearish at every strike price. Flow Velocity tracks live option money speed over time—complete with interactive GEXBot-style Session Playback.",
    },
    {
      q: "Do I need an account or separate options data feed to explore?",
      a: "No! You can open the Web Terminal, NinjaTrader 8 & ATAS hub, and Pricing pages right away with no sign-in required. Desktop add-ons connect directly through GEXZORA without a separate OPRA options feed.",
    },
    {
      q: "What happens before I add a GEXBot API key?",
      a: "In AUTO mode, GEXZORA runs a deterministic Demo Simulation Engine so every view—Web Terminal, Indicators Bridge, and Pricing previews—works immediately. As soon as you save your GEXBot key in /admin, live feeds activate.",
    },
    {
      q: "What about GEXBot commercial redistribution licensing?",
      a: "Personal GEXBot plans cover individual trading only. Before launching a multi-user SaaS publicly, obtain a Single-Key or Managed-Key commercial license from GEXBot (admin@gexbot.com).",
    },
  ];

  const liveRadarItems = radar.filter((item) => item.source === "LIVE_GEXBOT");
  const marqueeItems =
    liveRadarItems.length > 0 ? [...liveRadarItems, ...liveRadarItems] : [];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />

      {/* Ambient Atmospheric Orbs & Grid */}
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-60" />
      <div
        className="pointer-events-none fixed -left-40 top-20 h-[520px] w-[520px] rounded-full bg-[#1d9bf0]/10 blur-[140px]"
        aria-hidden
      />
      <div
        className="pointer-events-none fixed -right-40 bottom-20 h-[480px] w-[480px] rounded-full bg-blue-600/10 blur-[140px]"
        aria-hidden
      />

      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#04060b]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/">
            <GexzoraBrand subtitle="GEX + ORDERFLOW SUITE" />
          </Link>

          <nav className="hidden items-center gap-7 font-mono text-[11px] tracking-wider text-slate-400 md:flex">
            <Link href="/classic" className="transition hover:text-white">
              TERMINAL
            </Link>
            <Link href="/monitor" className="text-amber-300 transition hover:text-white">
              SESSION MONITOR
            </Link>
            <Link href="/indicators" className="text-sky-300 transition hover:text-white">
              NT8 & ATAS
            </Link>
            <Link href="/billing" className="transition hover:text-white">
              PLANS
            </Link>
            <a href="#pricing" className="transition hover:text-white">
              PRICING
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 font-mono text-xs">
            <ThemeToggleButton />
            <Link
              href="/monitor"
              className="hidden rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-amber-200 transition hover:bg-amber-400/20 lg:inline-block"
            >
              MONITOR
            </Link>
            <Link
              href="/login"
              className="hidden rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white lg:inline-block"
            >
              LOGIN
            </Link>
            <Link
              href="/admin"
              className="hidden rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white sm:inline-block"
            >
              ADMIN
            </Link>
            <Link
              href="/classic"
              className="group inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-4 py-1.5 font-bold text-white shadow-[0_0_24px_rgba(29,155,240,0.35)] transition hover:brightness-110"
            >
              <span>OPEN TERMINAL</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Live API Ticker Marquee (Only shown when live GEXBot data is active; otherwise clean capability strip) */}
      <div className="relative z-10 overflow-hidden border-b border-white/[0.06] bg-[#05070c]/90 py-2">
        {marqueeItems.length > 0 ? (
          <div className="flex w-max animate-marquee items-center gap-8 px-4 font-mono text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              LIVE
            </span>
            {marqueeItems.map((item, idx) => (
              <Link
                key={`${item.symbol}-${idx}`}
                href={`/classic?ticker=${item.symbol}`}
                className="flex items-center gap-2.5 text-slate-300 transition hover:text-white"
              >
                <span className="font-bold text-white">{item.symbol}</span>
                <span className="text-amber-300">{item.spot.toFixed(2)}</span>
                <span
                  className={
                    item.sumGexVol >= 0 ? "text-emerald-400" : "text-rose-400"
                  }
                >
                  {formatCompactNumber(item.sumGexVol)}
                </span>
                <span className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[9px] text-sky-300">
                  0γ {item.zeroGamma}
                </span>
                <span className="text-slate-700">|</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3.5 gap-y-1 px-4 font-mono text-[10px] text-slate-400">
            <span className="font-bold text-sky-300">GEXZORA SUITE</span>
            <span className="text-slate-600">•</span>
            <span>Real-Time Gamma Terminal</span>
            <span className="text-slate-600">•</span>
            <span>Big Trades &amp; Sweeps</span>
            <span className="text-slate-600">•</span>
            <span>Orderflow Footprint</span>
            <span className="text-slate-600">•</span>
            <span>Liquidity Heatmap &amp; DOM</span>
            <span className="text-slate-600">•</span>
            <span>Volume &amp; Market Profile (TPO)</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-300">NinjaTrader 8 &amp; ATAS</span>
          </div>
        )}
      </div>

      {/* SECTION 1: HERO + 3D MOTION POSTER */}
      <section className="relative z-10 border-b border-white/[0.07] py-14 lg:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold text-sky-300 backdrop-blur">
              <Sparkles className="h-3 w-3 text-sky-400" />
              <span>
                {publicCfg?.hasApiKey
                  ? "LIVE GEX TERMINAL + NT8 & ATAS ORDERFLOW SUITE"
                  : "WEB GAMMA TERMINAL + NINJATRADER 8 & ATAS"}
              </span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-tight text-chrome sm:text-5xl lg:text-[54px]">
              Gamma Levels &amp;{" "}
              <span className="text-chrome-blue">Institutional Orderflow.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
              <strong className="text-slate-200">GEXZORA</strong> unites a real-time options gamma web terminal with native{" "}
              <strong className="text-white">NinjaTrader 8 &amp; ATAS</strong> indicators for{" "}
              <strong className="text-sky-300">Big Trades</strong>,{" "}
              <strong className="text-sky-300">Footprint</strong>,{" "}
              <strong className="text-sky-300">Liquidity Heatmap</strong>,{" "}
              <strong className="text-sky-300">Volume Profile</strong>, and{" "}
              <strong className="text-sky-300">Market Profile (TPO)</strong>.
            </p>

            {/* Indicator & Terminal Highlight Chips */}
            <div className="mt-5 flex flex-wrap gap-2 font-mono text-[10px]">
              {[
                "Big Trades & Sweeps",
                "Orderflow Footprint",
                "Liquidity Heatmap",
                "Volume Profile",
                "Market Profile (TPO)",
                "CVD & VWAP",
                "Live GEX Walls",
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 font-mono text-xs">
              <Link
                href="/classic"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-6 py-3.5 font-bold text-white shadow-[0_0_35px_rgba(29,155,240,0.4)] transition hover:scale-[1.02]"
              >
                <span>OPEN WEB TERMINAL</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/indicators"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-3.5 font-semibold text-sky-200 backdrop-blur transition hover:bg-sky-500/20"
              >
                <Monitor className="h-3.5 w-3.5 text-sky-400" />
                NT8 & ATAS INDICATORS
              </Link>

              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/[0.08]"
              >
                PRICING
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <HeroMotionPoster spxData={spxData} />
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: WEB TERMINAL + SESSION MONITOR VIEWS */}
      <section id="engines" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
              Web Terminal Modules
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-chrome sm:text-4xl">
              Zero Confusion. Plain English Views.
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Everything is organized into clean dedicated pages anyone can read at a glance, with 1-second live updates and session replay.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {/* Engine 1: Core Walls */}
            <SpotlightCard delay={0.05} className="p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  /classic
                </span>
                <BarChart3 className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                Core Walls
              </h3>
              <p className="mt-1 font-mono text-[11px] text-emerald-300">
                Ceilings, Floors &amp; Flip Line
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Live intraday candlesticks alongside Call Wall, Put Wall, Zero Gamma, ES/NQ futures conversion, and session playback.
              </p>
              <Link
                href="/classic"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-300 hover:text-white"
              >
                Open Core Walls <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>

            {/* Engine 2: Dealer Pulse */}
            <SpotlightCard delay={0.1} className="p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                  /state
                </span>
                <Layers className="h-5 w-5 text-sky-400" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                Dealer Pulse
              </h3>
              <p className="mt-1 font-mono text-[11px] text-sky-300">
                Gamma, Delta, Vanna &amp; Charm
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                See where market makers are stacked bullish or bearish across every strike in a clean sortable ladder and matrix.
              </p>
              <Link
                href="/state"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-300 hover:text-white"
              >
                Open Dealer Pulse <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>

            {/* Engine 3: Flow Velocity */}
            <SpotlightCard delay={0.15} className="p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  /orderflow
                </span>
                <Activity className="h-5 w-5 text-amber-300" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                Flow Velocity
              </h3>
              <p className="mt-1 font-mono text-[11px] text-amber-300">
                Intraday Hedging Speed
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Watch buying and selling hedging impulse unfold over time with green/red flow bars and full playback scrubbing.
              </p>
              <Link
                href="/orderflow"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-300 hover:text-white"
              >
                Launch Flow Velocity <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>

            {/* Engine 4: Session Monitor */}
            <SpotlightCard delay={0.2} className="p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                  /monitor
                </span>
                <Gauge className="h-5 w-5 text-amber-300" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                Session Monitor
              </h3>
              <p className="mt-1 font-mono text-[11px] text-amber-200">
                10-Second Regime &amp; Playbook
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Instant plain-English read: Calm vs. Fast market regime, conviction score, key walls ladder, and max-change flow signal.
              </p>
              <Link
                href="/monitor"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-300 hover:text-white"
              >
                Open Session Monitor <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE PRODUCT MOTION STAGE */}
      <section id="showcase" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
                Interactive Platform Preview
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-chrome sm:text-4xl">
                Inspect Every Module Live
              </h2>
            </div>
            <Link
              href="/classic"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-sky-400 hover:text-sky-300"
            >
              Open Full Terminal <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ShowcaseMotionStage />
        </div>
      </section>

      {/* SECTION 4: NINJATRADER 8 & ATAS ORDERFLOW, PROFILES & GAMMA INDICATORS */}
      <section id="desktop-suite" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-400">
                Desktop Indicators • NinjaTrader 8 &amp; ATAS
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-chrome sm:text-4xl">
                Big Trades, Footprint, Heatmap &amp; Profiles
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Professional futures orderflow and market structure indicators built natively for NinjaTrader 8 and ATAS—paired with live options gamma levels.
              </p>
            </div>
            <Link
              href="/indicators"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-2.5 font-mono text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              EXPLORE ALL INDICATORS
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Flame,
                badge: "ORDERFLOW",
                t: "Big Trades & Sweeps",
                d: "Institutional block print bubbles, aggressive market sweeps, and hidden iceberg reload alerts on ES, NQ, GC, and CL.",
                tone: "text-rose-400",
              },
              {
                icon: Grid,
                badge: "FOOTPRINT",
                t: "Orderflow Footprint Pro",
                d: "Bid × Ask volume clusters, stacked buying/selling imbalances, per-bar POC, and unfinished auction markers.",
                tone: "text-emerald-400",
              },
              {
                icon: Waves,
                badge: "LIQUIDITY",
                t: "Orderflow Heatmap & DOM",
                d: "Real-time Level 2 resting limit liquidity depth, orderbook pulls, spoofing detection, and absorption walls.",
                tone: "text-sky-400",
              },
              {
                icon: AlignLeft,
                badge: "PROFILE",
                t: "Volume Profile Suite",
                d: "Session, composite, and range volume profiles with POC, VAH/VAL, HVN/LVN nodes, and naked POC tracking.",
                tone: "text-amber-300",
              },
              {
                icon: BarChart3,
                badge: "TPO",
                t: "Market Profile (TPO)",
                d: "30-minute TPO letter distributions, Initial Balance (IBH/IBL), single prints, excess tails, and poor highs/lows.",
                tone: "text-cyan-300",
              },
              {
                icon: TrendingUp,
                badge: "DELTA",
                t: "Cumulative Delta (CVD)",
                d: "Net aggressive buyer vs. seller delta bars with automatic price-vs-delta absorption & exhaustion divergences.",
                tone: "text-emerald-300",
              },
              {
                icon: Activity,
                badge: "VWAP",
                t: "Anchored & Session VWAP",
                d: "Institutional VWAP with 1σ / 2σ / 3σ standard deviation bands and multi-session swing anchor points.",
                tone: "text-indigo-300",
              },
              {
                icon: Layers,
                badge: "GEX BRIDGE",
                t: "Native GEX Levels + Cloud",
                d: "Live Call Wall, Put Wall, Zero γ & Gamma Cloud projected directly onto your NinjaTrader 8 and ATAS charts.",
                tone: "text-sky-300",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <SpotlightCard key={item.t} delay={idx * 0.04} className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] font-bold text-slate-300">
                      {item.badge}
                    </span>
                    <Icon className={`h-4 w-4 ${item.tone}`} />
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-white">
                    {item.t}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {item.d}
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: ARCHITECTURE & OPS ADMIN */}
      <section className="relative z-10 border-b border-white/[0.07] py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 md:grid-cols-3">
          {[
            {
              icon: Server,
              title: "1. Zero-Key-Exposure Proxy",
              desc: "Your GEXBot Bearer key remains encrypted server-side. Responses are cached with configurable TTLs to protect upstream quotas.",
            },
            {
              icon: Cpu,
              title: "2. Auto Demo ↔ Live Switch",
              desc: "Runs realistic market simulation until you paste your GEXBot key in /admin—zero broken charts or downtime.",
            },
            {
              icon: Bell,
              title: "3. Operations Control Center",
              desc: "Toggle Greeks, manage NT8/ATAS releases, broadcast global banners, manage user plans, and inspect audit logs dynamically.",
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <SpotlightCard key={item.title} delay={i * 0.08} className="p-6">
                <Icon className="h-5 w-5 text-sky-400" />
                <h3 className="mt-3 font-mono text-sm font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: PRICING PLANS & FULL SPEC MATRIX */}
      <section id="pricing" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
                Live Admin-Synced Tiers
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-chrome sm:text-4xl">
                Transparent Plans & Full Spec Matrix
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Start in Demo mode free, or unlock Core Walls, Dealer Pulse, Flow Velocity, and the NT8 & ATAS Orderflow Suite.
              </p>
            </div>

            <div className="relative flex rounded-xl border border-white/10 bg-[#070a10] p-1 font-mono text-xs">
              {(["monthly", "annual"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setBilling(mode)}
                  className={`relative px-4 py-2 transition-colors ${
                    billing === mode
                      ? "font-bold text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {billing === mode && (
                    <motion.div
                      layoutId="billingTogglePill"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-lg border border-sky-500/40 bg-[#1d9bf0]/20"
                    />
                  )}
                  <span className="relative z-10">
                    {mode === "monthly" ? "MONTHLY" : "ANNUAL (-20%)"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {plans.map((plan, idx) => {
              const isPro = plan.id === "pro";
              const isCore = plan.id === "core";
              const price =
                plan.priceMonthly === 0
                  ? 0
                  : billing === "annual"
                  ? Math.round(plan.priceMonthly * 0.8)
                  : plan.priceMonthly;

              const tierFeatures =
                plan.id === "free"
                  ? [
                      "SPY & QQQ Delayed / Demo Feed",
                      "Core Walls (0DTE Gamma & OI)",
                      "Call Wall, Put Wall & Zero Gamma",
                      "1 Concurrent Device Session",
                    ]
                  : plan.id === "core"
                  ? [
                      "All Enabled Tickers (SPX, NDX, Mag 7)",
                      "Core Walls + Dealer Pulse (γ & DEX)",
                      "Flow Velocity Subplots & Hotspots",
                      "NT8 / ATAS CSV & PineScript v5 Export",
                      "2 Concurrent Device Sessions",
                    ]
                  : [
                      "Ultra-Low Latency Live GEXBot Stream",
                      "All 4 Web Views: Classic, State, Orderflow & Monitor",
                      "NT8 & ATAS: Big Trades, Footprint, Heatmap, VP & TPO",
                      "Full Greeks: DEX, Vanna & Charm Heat Matrix",
                      "Synthetic Futures Basis (SPX→ES, NDX→NQ)",
                      "4 Concurrent Device Sessions",
                    ];

              const cardInner = (
                <div className="flex h-full flex-col justify-between rounded-2xl bg-[#070a10] p-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-white">
                        {plan.name}
                      </span>
                      {isPro && (
                        <span className="rounded-full border border-sky-400/50 bg-[#1d9bf0]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                          FULL DESK SUITE
                        </span>
                      )}
                      {isCore && (
                        <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                          POPULAR
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline gap-1.5 font-mono tabular-nums">
                      <AnimatePresence mode="popLayout">
                        <motion.span
                          key={price}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2 }}
                          className="text-4xl font-bold text-chrome"
                        >
                          ${price}
                        </motion.span>
                      </AnimatePresence>
                      <span className="text-xs text-slate-500">
                        / month {billing === "annual" && price > 0 ? "(billed yearly)" : ""}
                      </span>
                    </div>

                    <div className="mt-2 font-mono text-[11px] text-slate-400">
                      Delay: {plan.delaySeconds}s • Max Devices:{" "}
                      {plan.maxConcurrentSessions} • Tickers:{" "}
                      {plan.allowedTickers[0] === "*"
                        ? "All"
                        : plan.allowedTickers.join(", ")}
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-5 text-xs text-slate-300">
                      {tierFeatures.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isPro ? "text-sky-400" : "text-emerald-400"
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={checkoutPlan === plan.id}
                    onClick={() => handlePlanSelect(plan.id, price)}
                    className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-mono text-xs font-bold transition ${
                      isPro
                        ? "bg-gradient-to-r from-[#1d9bf0] to-blue-600 text-white shadow-[0_0_25px_rgba(29,155,240,0.35)] hover:brightness-110"
                        : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                    }`}
                  >
                    {checkoutPlan === plan.id
                      ? "OPENING CHECKOUT..."
                      : price === 0
                      ? "TRY DEMO TERMINAL"
                      : `START ${plan.name.toUpperCase()}`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );

              if (isPro) {
                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.15 }}
                    whileHover={{ y: -6 }}
                    className="relative overflow-hidden rounded-2xl p-[1.5px] shadow-[0_20px_70px_rgba(29,155,240,0.18)]"
                  >
                    <div className="pointer-events-none absolute -inset-[120%] animate-conic-spin bg-[conic-gradient(from_0deg,transparent_0_280deg,#1d9bf0_320deg,#93c5fd_345deg,transparent_360deg)]" />
                    <div className="relative z-10 h-full rounded-2xl bg-[#070a10]">
                      {cardInner}
                    </div>
                  </motion.div>
                );
              }

              return (
                <SpotlightCard key={plan.id} delay={idx * 0.08}>
                  {cardInner}
                </SpotlightCard>
              );
            })}
          </div>

          <div className="mt-12 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#06080e]/90 backdrop-blur">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Capability / Spec</th>
                  <th className="px-5 py-3.5">Free / Delayed</th>
                  <th className="px-5 py-3.5">GEX Core</th>
                  <th className="px-5 py-3.5 text-sky-300">
                    Pro Greeks + Futures
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {comparisonRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-sans font-medium text-slate-200">
                      {row.feature}
                    </td>
                    <td className="px-5 py-3 text-slate-400">{row.free}</td>
                    <td className="px-5 py-3 text-slate-300">{row.core}</td>
                    <td className="px-5 py-3 font-semibold text-sky-300">
                      {row.pro}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 7: FAQ */}
      <section id="faq" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-4xl px-4">
          <div className="text-center">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
              Technical & Licensing FAQ
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-chrome">
              Common Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070a10]/90 backdrop-blur"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-white transition hover:bg-white/[0.02]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-sky-400" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden border-t border-white/[0.06]"
                      >
                        <div className="px-5 py-4 text-xs leading-relaxed text-slate-400">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-[#030407] py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
          <GexzoraBrand subtitle="GEX + ORDERFLOW SUITE" />
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Informational analytics only — not financial advice. Powered by GEXBot v2 Proxy.
            </span>
          </div>
          <div className="flex gap-5 font-mono text-xs text-slate-400">
            <Link href="/classic" className="hover:text-white">
              Terminal
            </Link>
            <Link href="/monitor" className="hover:text-white">
              Session Monitor
            </Link>
            <Link href="/indicators" className="hover:text-white">
              NT8 & ATAS
            </Link>
            <Link href="/billing" className="hover:text-white">
              Plans
            </Link>
            <Link href="/login" className="hover:text-white">
              Login
            </Link>
            <Link href="/admin" className="hover:text-white">
              Admin Console
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
