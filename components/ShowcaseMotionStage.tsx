"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Layers,
  Monitor,
} from "lucide-react";

const TABS = [
  {
    id: "walls",
    code: "01",
    label: "Core Walls",
    icon: BarChart3,
    headline: "Exact Ceilings, Floors & Calm Flip Line on Your Chart",
    description:
      "Core Walls gives you today's Call Ceiling, Put Floor, and Flip Line right on top of candlesticks—plus instant ES/NQ futures prices and a full GEXBot-style Playback scrubber.",
    metrics: [
      { k: "KEY LINES", v: "Ceiling / Floor / Flip" },
      { k: "REPLAY", v: "Play / Pause Bar-by-Bar" },
      { k: "EXPORT", v: "TradingView Pine" },
    ],
    ctaHref: "/terminal?tab=walls",
    ctaLabel: "Open Core Walls",
  },
  {
    id: "pulse",
    code: "02",
    label: "Dealer Pulse",
    icon: Layers,
    headline: "See Who's Winning at Every Price in Plain English",
    description:
      "Switch cleanly between Gamma (Key Walls), Direction (Delta), Fear (Vanna), and Afternoon Decay (Charm) with simple green/red bars and an instant-sort price table.",
    metrics: [
      { k: "SIMPLE VIEWS", v: "Walls • Dir • Fear • Decay" },
      { k: "TABLE", v: "Tap Any Price for Alert" },
      { k: "EXPIRIES", v: "Today / Week / All" },
    ],
    ctaHref: "/terminal?tab=pulse",
    ctaLabel: "Open Dealer Pulse",
  },
  {
    id: "velocity",
    code: "03",
    label: "Flow Velocity",
    icon: Activity,
    headline: "Watch Option Money Speed Unfold Step-by-Step",
    description:
      "Compare stock price against real-time option buying pressure over the day—and drag the Playback bar at any speed (0.5x to 5x) to see how big moves started.",
    metrics: [
      { k: "PLAYBACK", v: "0.5x / 1x / 2x / 5x Speed" },
      { k: "HOTSPOTS", v: "1m / 5m / 15m / 30m" },
      { k: "ACCESS", v: "No Sign-In Needed" },
    ],
    ctaHref: "/terminal?tab=velocity",
    ctaLabel: "Open Flow Velocity",
  },
  {
    id: "desktop",
    code: "04",
    label: "NT8 & ATAS Suite",
    icon: Monitor,
    headline: "Dealer Walls + Footprint, Big Trades, Market & Volume Profiles",
    description:
      "Bring institutional options levels directly into NinjaTrader 8 and ATAS alongside a full Orderflow Indicator Suite: Footprint imbalances, Big Trades bubbles, Volume Profile, Market Profile TPO, and DOM Heatmaps.",
    metrics: [
      { k: "PLATFORMS", v: "NinjaTrader 8 + ATAS" },
      { k: "ORDERFLOW", v: "Footprint + Big Trades" },
      { k: "PROFILES", v: "Volume + TPO + DOM" },
    ],
    ctaHref: "/indicators",
    ctaLabel: "Explore Desktop Suite",
  },
] as const;

export default function ShowcaseMotionStage() {
  const [activeId, setActiveId] = useState<(typeof TABS)[number]["id"]>("walls");
  const active = TABS.find((t) => t.id === activeId) || TABS[0];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#06080e]/90 p-2 shadow-[0_30px_90px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-4">
      {/* Sliding Pill Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.07] pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveId(tab.id)}
              className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 font-mono text-xs font-semibold transition-colors ${
                isSelected ? "text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {isSelected && (
                <motion.div
                  layoutId="showcaseTabBg"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-xl border border-sky-500/40 bg-gradient-to-r from-[#1d9bf0]/20 to-blue-600/15"
                />
              )}
              <span className="relative z-10 text-[10px] text-sky-400">
                {tab.code}
              </span>
              <Icon className="relative z-10 h-3.5 w-3.5 text-sky-300" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Stage Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 items-center gap-6 p-4 lg:grid-cols-12 lg:p-6"
        >
          <div className="space-y-5 lg:col-span-5">
            <h3 className="font-display text-2xl font-bold leading-snug text-chrome">
              {active.headline}
            </h3>
            <p className="text-sm leading-relaxed text-slate-400">
              {active.description}
            </p>

            <div className="grid grid-cols-3 gap-2 font-mono">
              {active.metrics.map((m) => (
                <div
                  key={m.k}
                  className="rounded-xl border border-white/[0.07] bg-black/45 p-2.5"
                >
                  <div className="text-[9px] text-slate-500">{m.k}</div>
                  <div className="mt-1 text-[11px] font-bold text-sky-300">
                    {m.v}
                  </div>
                </div>
              ))}
            </div>

            <Link
              href={active.ctaHref}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/50 bg-[#1d9bf0]/20 px-4 py-2.5 font-mono text-xs font-bold text-white transition hover:bg-[#1d9bf0]/35"
            >
              {active.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#04060b] p-5 font-mono">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#1d9bf0]/15 blur-3xl" />

              {active.id === "walls" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>CORE WALLS • DUAL OI + VOLUME LADDER</span>
                    <span className="text-emerald-400">SPOT 6042.50</span>
                  </div>
                  {[
                    { s: "6070", neg: 12, pos: 88, oiPos: 95, tag: "CW" },
                    { s: "6060", neg: 18, pos: 64, oiPos: 74, tag: "" },
                    { s: "6050", neg: 26, pos: 52, oiPos: 60, tag: "" },
                    { s: "6040", neg: 42, pos: 46, oiPos: 50, tag: "SPOT" },
                    { s: "6030", neg: 58, pos: 28, oiPos: 32, tag: "0γ" },
                    { s: "6020", neg: 76, pos: 14, oiPos: 20, tag: "" },
                    { s: "6010", neg: 92, pos: 8, oiPos: 12, tag: "PW" },
                  ].map((r, i) => (
                    <div
                      key={r.s}
                      className="grid grid-cols-[1fr_58px_1fr] items-center gap-2 text-[11px]"
                    >
                      <div className="flex h-4 items-center justify-end overflow-hidden rounded-l bg-white/[0.03]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${r.neg}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05 }}
                          className="h-2.5 rounded-l bg-gradient-to-l from-rose-500 to-rose-700"
                        />
                      </div>
                      <div className="text-center text-[10px] font-bold text-slate-200">
                        {r.s}{" "}
                        {r.tag && (
                          <span className="text-[9px] text-sky-400">{r.tag}</span>
                        )}
                      </div>
                      <div className="relative flex h-4 items-center overflow-hidden rounded-r bg-white/[0.03]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${r.oiPos}%` }}
                          transition={{ duration: 0.65, delay: i * 0.04 }}
                          className="absolute inset-y-0 left-0 bg-emerald-500/20"
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${r.pos}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05 }}
                          className="relative z-10 h-2.5 rounded-r bg-gradient-to-r from-emerald-500 to-teal-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {active.id === "pulse" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>DEALER PULSE • CLASSIFIED GREEKS MATRIX</span>
                    <span className="text-sky-300">REAL-TIME FLOW</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-[10px]">
                    {[
                      { name: "GAMMA (γ)", val: "+1.42B", tone: "text-emerald-300 border-emerald-500/30" },
                      { name: "DELTA (DEX)", val: "+418M", tone: "text-sky-300 border-sky-500/30" },
                      { name: "VANNA", val: "+194M", tone: "text-indigo-300 border-indigo-500/30" },
                      { name: "CHARM", val: "-88M", tone: "text-amber-300 border-amber-500/30" },
                    ].map((g) => (
                      <div
                        key={g.name}
                        className={`rounded-xl border bg-black/50 p-2.5 ${g.tone}`}
                      >
                        <div className="text-[9px] text-slate-400">{g.name}</div>
                        <div className="mt-1 text-xs font-bold">{g.val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-black/50 p-3 text-[11px]">
                    {[
                      { strike: "6065", net: "+312M", dex: "+94M", tag: "CALL WALL" },
                      { strike: "6045", net: "+118M", dex: "+62M", tag: "ATM ZONE" },
                      { strike: "6030", net: "-18M", dex: "-24M", tag: "ZERO FLIP" },
                      { strike: "6015", net: "-265M", dex: "-115M", tag: "PUT WALL" },
                    ].map((row, idx) => (
                      <motion.div
                        key={row.strike}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.06 }}
                        className="grid grid-cols-4 items-center border-b border-white/[0.04] py-1 last:border-0"
                      >
                        <span className="font-bold text-white">{row.strike}</span>
                        <span
                          className={
                            row.net.startsWith("+")
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {row.net}
                        </span>
                        <span className="text-sky-300">{row.dex}</span>
                        <span className="text-right text-[9px] text-slate-400">
                          {row.tag}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {active.id === "velocity" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>FLOW VELOCITY • INTRADAY HEDGING SPEED</span>
                    <span className="text-emerald-400">AGG DEX +2.67M</span>
                  </div>
                  <div className="flex h-36 items-center gap-1.5 rounded-xl border border-white/[0.07] bg-black/50 px-4">
                    {[35, -22, 48, 65, -30, 82, 54, -45, 76, 92, 60, -28, 84].map(
                      (v, i) => {
                        const pos = v >= 0;
                        return (
                          <div
                            key={i}
                            className="flex h-full flex-1 flex-col justify-center"
                          >
                            <motion.div
                              initial={{ scaleY: 0 }}
                              animate={{ scaleY: 1 }}
                              transition={{ delay: i * 0.04, duration: 0.35 }}
                              style={{ height: `${Math.abs(v) * 0.65}%` }}
                              className={`w-full rounded-sm ${
                                pos
                                  ? "self-end bg-emerald-400/85 origin-bottom"
                                  : "self-start bg-rose-500/85 origin-top"
                              }`}
                            />
                          </div>
                        );
                      }
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div className="rounded-lg border border-white/[0.06] bg-black/40 p-2">
                      <span className="text-slate-500">1M HOTSPOT</span>
                      <div className="font-bold text-white">@6050 (+42M)</div>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-black/40 p-2">
                      <span className="text-slate-500">5M HOTSPOT</span>
                      <div className="font-bold text-white">@6065 (+118M)</div>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-black/40 p-2">
                      <span className="text-slate-500">15M HOTSPOT</span>
                      <div className="font-bold text-white">@6015 (-164M)</div>
                    </div>
                  </div>
                </div>
              )}

              {active.id === "desktop" && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>NINJATRADER 8 & ATAS ADD-ONS</span>
                    <span className="text-emerald-400">GAMMA + ORDERFLOW</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.06] p-3.5">
                      <div className="text-[10px] font-bold text-sky-300">
                        NINJATRADER 8 SUITE
                      </div>
                      <div className="mt-1 text-xs font-bold text-white">
                        GEXZORA_NT8_Suite.zip
                      </div>
                      <div className="mt-2 space-y-1 text-[10px] text-slate-400">
                        <div>• Dealer Walls + Gamma Clouds</div>
                        <div>• Footprint Pro + Big Trades</div>
                        <div>• Volume & Market Profile TPO</div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
                      <div className="text-[10px] font-bold text-emerald-300">
                        ATAS SUITE
                      </div>
                      <div className="mt-1 text-xs font-bold text-white">
                        Gexzora.ATAS.Suite.dll
                      </div>
                      <div className="mt-2 space-y-1 text-[10px] text-slate-400">
                        <div>• DOM Heatmap + Absorption</div>
                        <div>• CVD + Anchored VWAP</div>
                        <div>• Zero γ Flip Auto-Alerts</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-black/50 px-3 py-2 text-[10px] text-slate-300">
                    No separate options feed needed • Syncs directly via GEXZORA backend proxy
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
