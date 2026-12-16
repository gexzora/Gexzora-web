"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, useScroll, useTransform } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Cpu,
  Layers,
  Monitor,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { GexTerminalPayload, PlanConfig } from "@/lib/types";
import GexzoraBrand from "./GexzoraBrand";
import LegalLinks from "@/components/LegalLinks";
import SiteNavbar from "./SiteNavbar";
import SocialLinks from "./SocialLinks";
import { formatCompactNumber } from "./StrikeProfileChart";
import type { RadarTickerItem } from "./MultiTickerGrid";
import {
  KineticWords,
  ScrollProgressBeam,
  SpotlightCard,
} from "./MotionPrimitives";
import HeroMotionPoster from "./HeroMotionPoster";
import ShowcaseMotionStage from "./ShowcaseMotionStage";
import AntigravityFieldCanvas from "./AntigravityFieldCanvas";
import HeroTypewriter from "./HeroTypewriter";

const HERO_PHRASES = [
  "Institutional Orderflow.",
  "Dealer Gamma Walls.",
  "Live Hedging Velocity.",
  "NT8 & ATAS Execution.",
];

interface PublicConfigResponse {
  dataMode: "AUTO" | "LIVE" | "DEMO";
  hasApiKey: boolean;
  plans: PlanConfig[];
}

export default function HomeLanding() {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [pricingProduct, setPricingProduct] = useState<"web" | "indicators">("web");
  const [indicatorPlat, setIndicatorPlat] = useState<"atas" | "nt8" | "tv">("atas");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [publicCfg, setPublicCfg] = useState<PublicConfigResponse | null>(null);
  const [heroTicker, setHeroTicker] = useState<string>("SPX");
  const [spxData, setSpxData] = useState<GexTerminalPayload | null>(null);
  const [radar, setRadar] = useState<RadarTickerItem[]>([]);
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [showSpecs, setShowSpecs] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroTextY = useTransform(heroScroll, [0, 1], [0, -32]);
  const heroPosterY = useTransform(heroScroll, [0, 1], [0, -54]);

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
        const [cfgRes, radRes] = await Promise.all([
          fetch("/api/public/config", { cache: "no-store" }),
          fetch("/api/gex/radar?pkg=classic&category=zero", {
            cache: "no-store",
          }),
        ]);
        if (!active) return;
        if (cfgRes.ok) setPublicCfg(await cfgRes.json());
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

  useEffect(() => {
    let active = true;
    async function loadHeroTicker() {
      try {
        const gexRes = await fetch(
          `/api/gex?ticker=${encodeURIComponent(heroTicker)}&pkg=classic&category=zero`,
          { cache: "no-store" }
        );
        if (!active || !gexRes.ok) return;
        const g = await gexRes.json();
        setSpxData(g.payload || null);
      } catch {
        // Ignore transient network errors on hero ticker switch
      }
    }
    loadHeroTicker();
    return () => {
      active = false;
    };
  }, [heroTicker]);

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
      feature: "Z-Gamma Engine (OI & Vol)",
      free: "0DTE Only",
      core: "Full Suite + Candles",
      pro: "Full Suite + ES/NQ Overlay",
    },
    {
      feature: "D-Pulse Engine (GEX, DEX, Vanna, Charm)",
      free: "—",
      core: "Gamma + DEX",
      pro: "Full 4-Greek Heat Matrix",
    },
    {
      feature: "Velocity-X Engine (Agg DEX + Impulse)",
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
      q: "What is included in GEXZORA?",
      a: "You get two focused tools under one roof: the GEXZORA Web Platform (Z-Gamma, D-Pulse, Velocity-X, and Gexzora Glimpz) and our Indicators Marketplace for ATAS, NinjaTrader 8, TradingView, and automated strategies.",
    },
    {
      q: "Do I need an expensive separate options data feed?",
      a: "No. Both the Web Platform and our desktop indicator bridge work directly through GEXZORA with no extra OPRA options feed required.",
    },
    {
      q: "Can I try it free before buying?",
      a: "Yes. You can open the live Demo Web Terminal immediately with no credit card or sign-in required, and upgrade only when you're ready.",
    },
    {
      q: "Can I cancel or switch plans anytime?",
      a: "Yes. Monthly and annual plans can be upgraded, downgraded, or canceled anytime from your account.",
    },
  ];

  const liveRadarItems = radar.filter((item) => item.source === "LIVE_GEXBOT");
  const marqueeItems =
    liveRadarItems.length > 0 ? [...liveRadarItems, ...liveRadarItems] : [];

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen overflow-x-clip bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />

      {/* Ambient Atmospheric Orbs, Grid & Interactive Antigravity Particle Field */}
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-60" />
      <AntigravityFieldCanvas />
      <div
        className="pointer-events-none fixed -left-40 top-20 h-[520px] w-[520px] rounded-full bg-[#1d9bf0]/10 blur-[120px]"
        aria-hidden
      />
      <div
        className="pointer-events-none fixed -right-40 bottom-20 h-[480px] w-[480px] rounded-full bg-blue-600/10 blur-[120px]"
        aria-hidden
      />

      {/* Restructured Sticky Glass Navbar */}
      <SiteNavbar subtitle="GEX + ORDERFLOW SUITE" />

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

      {/* SECTION 1: HERO + 3D MOTION POSTER (Staggered Empty -> Print -> Slide-In Choreography) */}
      <section
        ref={heroRef}
        className="relative z-10 border-b border-white/[0.07] py-14 lg:py-24"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 lg:grid-cols-12">
          <motion.div
            style={{ y: heroTextY }}
            className="lg:col-span-6 will-change-transform"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold text-sky-300 backdrop-blur"
            >
              <Sparkles className="h-3 w-3 text-sky-400" />
              <span>
                {publicCfg?.hasApiKey
                  ? "LIVE GEX TERMINAL + NT8 & ATAS ORDERFLOW SUITE"
                  : "WEB GAMMA TERMINAL + NINJATRADER 8 & ATAS"}
              </span>
            </motion.div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-chrome sm:text-5xl lg:text-[50px]">
              <HeroTypewriter title="Gamma Levels &" phrases={HERO_PHRASES} />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base"
            >
              Simple, clean market structure tools at an affordable price. Read live gamma levels on the{" "}
              <strong className="text-white">GEXZORA Web Platform</strong> or trade with native{" "}
              <strong className="text-sky-300">ATAS, NinjaTrader 8 &amp; TradingView</strong> indicators.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3 font-mono text-xs"
            >
              <Link
                href="/classic"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-6 py-3.5 font-bold text-white shadow-[0_0_35px_rgba(29,155,240,0.4)] transition hover:scale-[1.02]"
              >
                <span>TRY FREE DEMO</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/indicators"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-3.5 font-semibold text-sky-200 backdrop-blur transition hover:bg-sky-500/20"
              >
                <Monitor className="h-3.5 w-3.5 text-sky-400" />
                BROWSE INDICATORS
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 1.0 }}
              className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Free Demo — no sign-in required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Plans from ${plans.find((p) => p.priceMonthly > 0)?.priceMonthly ?? 49}/mo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Cancel anytime
              </span>
            </motion.div>
          </motion.div>

          <motion.div
            style={{ y: heroPosterY }}
            initial={{ opacity: 0, x: 48, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 will-change-transform"
          >
            <HeroMotionPoster
              spxData={spxData}
              selectedTicker={heroTicker}
              onSelectTicker={setHeroTicker}
            />
          </motion.div>
        </div>
      </section>

      {/* How it works: three plain steps for first-time visitors */}
      <section className="relative z-10 border-b border-white/[0.07] py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 md:grid-cols-3">
          {[
            { title: "Open the free demo", text: "No sign-up and no card. Pick a symbol such as SPX or QQQ.", href: "/classic", link: "Open the demo" },
            { title: "Read three lines", text: "Ceiling, floor and flip line show where price may slow down or speed up.", href: "/docs", link: "See how to read them" },
            { title: "Follow the plain plan", text: "Gexzora Glimpz says in one sentence whether the day looks calm, fast or unclear.", href: "/monitor", link: "Open Glimpz" },
          ].map((step, i) => (
            <SpotlightCard key={step.title} delay={i * 0.06} className="p-6">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">Step {i + 1}</div>
              <h3 className="mt-3 font-display text-lg font-bold text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.text}</p>
              <Link href={step.href} className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-300 hover:text-white">
                {step.link} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* SECTION 2: TWO CLEAR PRODUCT ECOSYSTEMS + INTERACTIVE STAGE */}
      <section id="engines" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
              Two Focused Products
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
              <KineticWords text="Everything You Need. Zero Clutter." className="text-chrome" />
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Choose our browser-based GEX Platform, our native desktop Indicators, or combine both.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SpotlightCard delay={0.05} className="p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                  WEB PLATFORM
                </span>
                <BarChart3 className="h-5 w-5 text-sky-400" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                GEXZORA Platform
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                Read market ceilings, floors, and real-time option flow in plain English across Z-Gamma, D-Pulse, Velocity-X, and Gexzora Glimpz — right in your browser.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px]">
                <Link href="/classic" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-sky-400/50 hover:text-white">
                  Z-Gamma
                </Link>
                <Link href="/state" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-sky-400/50 hover:text-white">
                  D-Pulse
                </Link>
                <Link href="/orderflow" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-sky-400/50 hover:text-white">
                  Velocity-X
                </Link>
                <Link href="/monitor" className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-amber-200 hover:border-amber-400/60">
                  Gexzora Glimpz
                </Link>
              </div>
              <Link
                href="/classic"
                className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-300 hover:text-white"
              >
                Open Web Platform <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </SpotlightCard>

            <SpotlightCard delay={0.1} className="p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  INDICATORS MARKETPLACE
                </span>
                <Layers className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Indicators &amp; Strategies
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                Ready-to-use chart overlays, orderflow tools, and systematic strategies built for ATAS, NinjaTrader 8, and TradingView.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px]">
                <Link href="/indicators/atas" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-emerald-400/50 hover:text-white">
                  ATAS
                </Link>
                <Link href="/indicators/ninjatrader-8" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-emerald-400/50 hover:text-white">
                  NinjaTrader 8
                </Link>
                <Link href="/indicators/tradingview" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-emerald-400/50 hover:text-white">
                  TradingView
                </Link>
                <Link href="/indicators/strategies" className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-emerald-400/50 hover:text-white">
                  Strategies &amp; Algorithms
                </Link>
              </div>
              <Link
                href="/indicators"
                className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300 hover:text-white"
              >
                Explore Marketplace <ArrowRight className="h-3.5 w-3.5" />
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
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                <KineticWords text="Inspect Every Module Live" className="text-chrome" />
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

      {/* SECTION 4: 4 CLEAN INDICATOR PLATFORM CATEGORIES */}
      <section id="desktop-suite" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-400">
                Indicator Marketplace
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                <KineticWords text="Built for Your Trading Platform" className="text-chrome" />
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Browse modular indicators and automated strategies by platform — simple setup with clear documentation.
              </p>
            </div>
            <Link
              href="/indicators"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-2.5 font-mono text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              OPEN MARKETPLACE
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                badge: "DESKTOP",
                t: "ATAS",
                d: "Native C# Dealer Walls, Footprint clusters, and Big Trades markers directly on ATAS charts.",
                href: "/indicators/atas",
                tone: "text-sky-400",
              },
              {
                icon: Monitor,
                badge: "DESKTOP",
                t: "NinjaTrader 8",
                d: "Compiled NinjaScript add-ons for Gamma Walls, Liquidity Heatmap, Volume & Market Profile.",
                href: "/indicators/ninjatrader-8",
                tone: "text-emerald-400",
              },
              {
                icon: Activity,
                badge: "WEB & MOBILE",
                t: "TradingView",
                d: "Clean invite-only Pine Script overlays for daily Call Wall, Put Wall, and Zero Flip alerts.",
                href: "/indicators/tradingview",
                tone: "text-cyan-300",
              },
              {
                icon: Cpu,
                badge: "AUTOMATION",
                t: "Strategies & Algorithms",
                d: "Rule-based execution frameworks built around dealer gamma positioning and key price levels.",
                href: "/indicators/strategies",
                tone: "text-amber-300",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <SpotlightCard key={item.t} delay={idx * 0.05} className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] font-bold text-slate-300">
                      {item.badge}
                    </span>
                    <Icon className={`h-4 w-4 ${item.tone}`} />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">
                    {item.t}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {item.d}
                  </p>
                  <Link
                    href={item.href}
                    className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-300 hover:text-white"
                  >
                    Browse {item.t} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: BUYER TRUST PILLARS */}
      <section className="relative z-10 border-b border-white/[0.07] py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 md:grid-cols-3">
          {[
            {
              icon: Zap,
              title: "1. 5-Minute Setup",
              desc: "Open the web platform in one click or import your desktop indicator package with step-by-step guides.",
            },
            {
              icon: ShieldCheck,
              title: "2. No Extra Data Feed Needed",
              desc: "Options gamma levels and futures basis conversion work out of the box — no expensive OPRA subscription required.",
            },
            {
              icon: Check,
              title: "3. Simple & Affordable",
              desc: "Start free in Demo mode and upgrade only when you want live streaming feeds or full indicator access.",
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

      {/* SECTION 6: PRICING PLANS (SEPARATE WEB PLATFORM VS INDICATORS) */}
      <section id="pricing" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
                Simple Product Pricing
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                <KineticWords text="Plans Built for Every Trader" className="text-chrome" />
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Choose between the GEXZORA Web Platform or standalone Indicator &amp; Strategy packages.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Product Category Switcher: Web Platform vs Indicators */}
              <div className="relative flex rounded-xl border border-white/10 bg-[#070a10] p-1 font-mono text-xs">
                {(
                  [
                    { id: "web", label: "GEXZORA WEB" },
                    { id: "indicators", label: "INDICATORS & ALGOS" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPricingProduct(tab.id)}
                    className={`relative px-4 py-2 transition-colors ${
                      pricingProduct === tab.id
                        ? "font-bold text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {pricingProduct === tab.id && (
                      <motion.div
                        layoutId="pricingProductPill"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-lg border border-emerald-500/40 bg-emerald-500/20"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="relative flex rounded-xl border border-white/10 bg-[#070a10] p-1 font-mono text-xs">
                {(["monthly", "annual"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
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
          </div>

          <AnimatePresence mode="wait">
            {pricingProduct === "web" ? (
              <motion.div
                key="pricing-web"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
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
                      "Z-Gamma (0DTE Gamma & OI)",
                      "Call Wall, Put Wall & Zero Gamma",
                      "1 Concurrent Device Session",
                    ]
                  : plan.id === "core"
                  ? [
                      "All Enabled Tickers (SPX, NDX, Mag 7)",
                      "Z-Gamma + D-Pulse (γ & DEX)",
                      "Velocity-X Subplots & Hotspots",
                      "NT8 / ATAS CSV & PineScript v5 Export",
                      "2 Concurrent Device Sessions",
                    ]
                  : [
                      "Ultra-Low Latency Live Options Stream",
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

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setShowSpecs((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-5 py-2.5 font-mono text-xs font-semibold text-slate-300 transition hover:border-white/30 hover:text-white"
            >
              <span>{showSpecs ? "Hide full spec matrix" : "Compare full specs"}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showSpecs ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {showSpecs && (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#06080e]/90 backdrop-blur">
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
          )}
              </motion.div>
            ) : (
              <motion.div
                key="pricing-indicators"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 space-y-8"
              >
                {/* Separate Platform Tabs for Indicators (ATAS vs NinjaTrader 8 vs TradingView) */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#060910] p-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {(
                      [
                        { id: "atas", label: "ATAS", sub: "Native .dll" },
                        { id: "nt8", label: "NinjaTrader 8", sub: "NinjaScript" },
                        { id: "tv", label: "TradingView", sub: "Pine v5" },
                      ] as const
                    ).map((plat) => (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => setIndicatorPlat(plat.id)}
                        className={`relative flex items-center gap-2 rounded-xl px-4 py-2 transition-colors ${
                          indicatorPlat === plat.id
                            ? "font-bold text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {indicatorPlat === plat.id && (
                          <motion.div
                            layoutId="indicatorPlatPricingPill"
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                            className="absolute inset-0 rounded-xl border border-sky-400/50 bg-[#1d9bf0]/20"
                          />
                        )}
                        <span className="relative z-10">{plat.label}</span>
                        <span className="relative z-10 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-slate-300">
                          {plat.sub}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
                    <span className="rounded border border-sky-500/25 bg-sky-500/10 px-2 py-1 text-sky-300">
                      Orderflow
                    </span>
                    <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-emerald-300">
                      VP &amp; MP (TPO)
                    </span>
                    <span className="rounded border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-amber-300">
                      MBO &amp; Liquidity
                    </span>
                  </div>
                </div>

                {(() => {
                  const catalogByPlat = {
                    atas: [
                      {
                        category: "ORDERFLOW",
                        title: "ATAS Orderflow",
                        monthly: 29,
                        note: "Footprint, Big Trades & CVD",
                        badge: "STARTER",
                        featured: false,
                        href: "/indicators/atas",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "Orderflow Footprint & Imbalance",
                          "Big Trades & Sweep Bubbles",
                          "Cumulative Delta (CVD) + Divergence",
                          "1 ATAS Machine License",
                        ],
                      },
                      {
                        category: "VP • MP • MBO",
                        title: "ATAS Profiles & MBO",
                        monthly: 49,
                        note: "Volume Profile, Market Profile & MBO",
                        badge: "PRO TOOLS",
                        featured: false,
                        href: "/indicators/atas",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "Volume Profile (POC, VAH/VAL, HVN/LVN)",
                          "Market Profile (TPO) & Initial Balance",
                          "Market By Order (MBO) Queue Depth",
                          "Liquidity Heatmap & DOM Walls",
                        ],
                      },
                      {
                        category: "ALL MODULES",
                        title: "ATAS Complete Suite",
                        monthly: 69,
                        note: "Orderflow + VP/MP + MBO Bundle",
                        badge: "BEST VALUE",
                        featured: true,
                        href: "/indicators/atas",
                        ctaHref: "/billing?plan=pro",
                        items: [
                          "Full Orderflow (Footprint, Big Trades, CVD)",
                          "Full VP & Market Profile (TPO)",
                          "Full MBO & Orderbook Heatmap",
                          "2 ATAS Machine Licenses + Updates",
                        ],
                      },
                    ],
                    nt8: [
                      {
                        category: "ORDERFLOW",
                        title: "NT8 Orderflow",
                        monthly: 35,
                        note: "NinjaTrader 8 Orderflow Suite",
                        badge: "STARTER",
                        featured: false,
                        href: "/indicators/ninjatrader-8",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "NT8 Footprint & Stacked Imbalance",
                          "Big Trades & Iceberg Print Alerts",
                          "Cumulative Delta (CVD) & VWAP",
                          "1 NT8 Machine ID",
                        ],
                      },
                      {
                        category: "VP • MP • ORDER FLOW",
                        title: "GEXZORA Profile (NT8)",
                        monthly: 55,
                        note: "Volume Profile, TPO & Order Flow",
                        badge: "FLAGSHIP NT8",
                        featured: false,
                        href: "/indicators/ninjatrader-8/gexzora-profile",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "Volume Profile, Delta Profile & VWAP (2 SD)",
                          "Market Profile (TPO), Initial Balance & Structure",
                          "Naked POC, Prior Levels, Cross Alerts & HUD",
                          "Range Profile (Alt+Drag) & Bar-by-Bar Replay",
                        ],
                      },
                      {
                        category: "ALL MODULES",
                        title: "NT8 Complete Suite",
                        monthly: 79,
                        note: "All NT8 Orderflow + VP/MP + MBO",
                        badge: "BEST VALUE",
                        featured: true,
                        href: "/indicators/ninjatrader-8",
                        ctaHref: "/billing?plan=pro",
                        items: [
                          "Full NT8 Orderflow (Footprint, Big Trades, CVD)",
                          "Full Volume Profile & Market Profile (TPO)",
                          "Full MBO & DOM Liquidity Heatmap",
                          "2 NT8 Machine IDs + Priority Updates",
                        ],
                      },
                    ],
                    tv: [
                      {
                        category: "ORDERFLOW & VP",
                        title: "TV Orderflow & VP",
                        monthly: 19,
                        note: "Pine Script v5 Session Tools",
                        badge: "STARTER",
                        featured: false,
                        href: "/indicators/tradingview",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "Session Volume Profile (POC, VAH/VAL)",
                          "Cumulative Delta & VWAP Bands",
                          "Custom Alert Conditions",
                          "Web, Desktop & Mobile Sync",
                        ],
                      },
                      {
                        category: "VP & MP (TPO)",
                        title: "TV Profiles Complete",
                        monthly: 29,
                        note: "Volume Profile + Market Profile (TPO)",
                        badge: "BEST VALUE",
                        featured: true,
                        href: "/indicators/tradingview",
                        ctaHref: "/billing?plan=core",
                        items: [
                          "Volume Profile + Naked POCs",
                          "Market Profile (TPO) & Initial Balance",
                          "Multi-Session Anchored VWAP",
                          "All TradingView Plans Supported",
                        ],
                      },
                    ],
                  }[indicatorPlat];

                  return (
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={indicatorPlat}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className={`grid grid-cols-1 gap-6 ${
                          catalogByPlat.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"
                        }`}
                      >
                        {catalogByPlat.map((card, idx) => {
                          const price =
                            billing === "annual"
                              ? Math.round(card.monthly * 0.8)
                              : card.monthly;
                          return (
                            <SpotlightCard
                              key={card.title}
                              delay={idx * 0.05}
                              className={`p-7 ${
                                card.featured
                                  ? "border-sky-400/45 shadow-[0_20px_60px_rgba(29,155,240,0.14)]"
                                  : ""
                              }`}
                            >
                              <div className="flex h-full flex-col justify-between">
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[10px] font-bold tracking-wider text-sky-400">
                                      {card.category}
                                    </span>
                                    <span
                                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                        card.featured
                                          ? "border-sky-400/50 bg-[#1d9bf0]/20 text-sky-300"
                                          : "border-white/15 bg-white/[0.04] text-slate-300"
                                      }`}
                                    >
                                      {card.badge}
                                    </span>
                                  </div>

                                  <h3 className="mt-3 font-display text-xl font-bold text-white">
                                    {card.title}
                                  </h3>
                                  <div className="mt-1 text-xs text-slate-400">
                                    {card.note}
                                  </div>

                                  <div className="mt-5 flex items-baseline gap-1.5 font-mono tabular-nums">
                                    <AnimatePresence mode="popLayout">
                                      <motion.span
                                        key={`${card.title}-${price}`}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{ duration: 0.18 }}
                                        className="text-4xl font-bold text-chrome"
                                      >
                                        ${price}
                                      </motion.span>
                                    </AnimatePresence>
                                    <span className="text-xs text-slate-500">
                                      / month {billing === "annual" ? "(billed yearly)" : ""}
                                    </span>
                                  </div>

                                  <ul className="mt-5 space-y-2.5 border-t border-white/[0.07] pt-5 text-xs text-slate-300">
                                    {card.items.map((it) => (
                                      <li key={it} className="flex items-start gap-2">
                                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                        <span>{it}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="mt-7 space-y-2">
                                  <Link
                                    href={card.ctaHref}
                                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 font-mono text-xs font-bold transition ${
                                      card.featured
                                        ? "bg-gradient-to-r from-[#1d9bf0] to-blue-600 text-white shadow-[0_0_24px_rgba(29,155,240,0.3)] hover:brightness-110"
                                        : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                                    }`}
                                  >
                                    <span>GET STARTED</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </Link>
                                  <Link
                                    href={card.href}
                                    className="block w-full rounded-xl border border-white/10 bg-white/[0.02] py-2 text-center font-mono text-[11px] text-slate-400 hover:text-white"
                                  >
                                    View Specifications
                                  </Link>
                                </div>
                              </div>
                            </SpotlightCard>
                          );
                        })}
                      </motion.div>
                    </AnimatePresence>
                  );
                })()}

                {/* Coming Soon Notice: GEX on Indicators & Automated Algos */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-5 py-3.5 font-mono text-xs">
                  <div className="flex items-center gap-2.5 text-amber-200">
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Coming Soon for Indicators:</strong> Native GEX Levels Add-On &amp; Automated Strategies / Algos (ATAS &amp; NinjaTrader 8).
                    </span>
                  </div>
                  <Link
                    href="/indicators/strategies"
                    className="text-[11px] font-bold text-amber-300 hover:text-white"
                  >
                    Preview Algos Roadmap →
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* SECTION 7: FAQ */}
      <section id="faq" className="relative z-10 border-b border-white/[0.07] py-20">
        <div className="mx-auto max-w-4xl px-4">
          <div className="text-center">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
              Technical & Licensing FAQ
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold">
              <KineticWords text="Common Questions" className="text-chrome" />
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
              Informational analytics only — not financial advice.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-slate-400">
            <SocialLinks />
            <Link href="/classic" className="hover:text-white">
              Terminal
            </Link>
            <Link href="/monitor" className="hover:text-white">
              Gexzora Glimpz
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
        <LegalLinks />
      </footer>
    </div>
    </MotionConfig>
  );
}
