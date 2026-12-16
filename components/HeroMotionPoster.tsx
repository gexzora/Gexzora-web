"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Shield, Zap } from "lucide-react";
import type { GexTerminalPayload } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

const HERO_TICKERS = ["SPX", "SPY", "QQQ", "NVDA", "TSLA"] as const;

interface HeroMotionPosterProps {
  spxData: GexTerminalPayload | null;
  selectedTicker?: string;
  onSelectTicker?: (sym: string) => void;
}

export default function HeroMotionPoster({
  spxData,
  selectedTicker = "SPX",
  onSelectTicker,
}: HeroMotionPosterProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const glareX = useTransform(smoothX, [-0.5, 0.5], ["15%", "85%"]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], ["15%", "85%"]);
  const glareBg = useMotionTemplate`radial-gradient(450px circle at ${glareX} ${glareY}, rgba(56,189,248,0.16), transparent 70%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const previewStrikes = spxData
    ? [...spxData.strikes]
        .sort((a, b) => Math.abs(b.netGexVol) - Math.abs(a.netGexVol))
        .slice(0, 7)
        .sort((a, b) => b.strike - a.strike)
    : [];
  const maxAbs = Math.max(
    1,
    ...previewStrikes.map((s) => Math.abs(s.netGexVol))
  );

  return (
    <div
      className="relative py-4"
      style={{ perspective: "1200px" }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Ambient sapphire/chrome back-glow */}
      <motion.div
        animate={{ scale: [1, 1.07, 1], opacity: [0.45, 0.72, 0.45] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -inset-6 rounded-3xl bg-gradient-to-tr from-[#1d9bf0]/25 via-sky-400/10 to-slate-200/10 blur-3xl"
      />

      {/* Floating Satellite Pill 1 (Top Right) */}
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-2 -top-2 z-20 hidden items-center gap-2 rounded-xl border border-emerald-400/30 bg-[#070b12]/90 px-3 py-2 font-mono text-[11px] shadow-2xl backdrop-blur-xl sm:flex"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <div>
          <div className="text-[9px] text-slate-400">CALL WALL</div>
          <div className="font-bold text-emerald-300 tabular-nums">
            {spxData ? spxData.majors.callWall.toFixed(2) : "6065.00"}
          </div>
        </div>
      </motion.div>

      {/* Floating Satellite Pill 2 (Bottom Left) */}
      <motion.div
        animate={{ y: [0, 9, 0] }}
        transition={{
          duration: 5.0,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.6,
        }}
        className="absolute -bottom-3 -left-3 z-20 hidden items-center gap-2.5 rounded-xl border border-sky-400/35 bg-[#070b12]/90 px-3.5 py-2 font-mono text-[11px] shadow-2xl backdrop-blur-xl sm:flex"
      >
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-sky-400" />
          <div>
            <div className="text-[9px] text-slate-400">
              {spxData?.futures ? `FUTURES ${spxData.futures.futuresSymbol} BASIS` : "PUT WALL"}
            </div>
            <div className="font-bold text-sky-300 tabular-nums">
              {spxData?.futures
                ? `${spxData.futures.futuresSpot.toFixed(2)} (+${spxData.futures.basis})`
                : spxData
                ? spxData.majors.putWall.toFixed(2)
                : "6015.00"}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main 3D Motion Poster Card */}
      <motion.div
        ref={cardRef}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#0d111a]/95 to-[#05070c]/98 shadow-[0_30px_90px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
      >
        {/* Dynamic pointer glare */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-10"
          style={{ background: glareBg }}
        />

        {/* Animated holographic shimmer sweep across poster */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent animate-shimmer" />

        {/* Poster Top Chrome Header + Interactive Ticker Switcher */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/gexzora-logo.jpg"
              alt="GEXZORA"
              className="h-6 w-6 rounded-md object-cover ring-1 ring-white/20"
            />
            <div>
              <div className="font-display text-xs font-bold tracking-[0.22em] text-chrome">
                GEXZORA
              </div>
              <div className="font-mono text-[9px] text-slate-500">
                LIVE PREVIEW • {selectedTicker} 0DTE
              </div>
            </div>
          </div>

          {onSelectTicker && (
            <div
              role="group"
              aria-label="Preview ticker"
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 p-0.5 font-mono text-[10px]"
            >
              {HERO_TICKERS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => onSelectTicker(sym)}
                  className={`rounded-md px-2 py-0.5 font-bold transition ${
                    selectedTicker === sym
                      ? "bg-[#1d9bf0] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
            {spxData?.source === "LIVE_GEXBOT" ? "LIVE OPRA" : "REALTIME SIM"}
          </span>
        </div>

        {/* Poster Body */}
        <div className="relative z-20 p-5 font-mono tabular-nums">
          {/* Spot & Net Gamma Banner */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3">
              <div className="text-[10px] text-slate-400">{selectedTicker} SPOT</div>
              <div className="mt-1 text-2xl font-bold text-amber-300">
                {spxData ? spxData.spot.toFixed(2) : "6042.50"}
              </div>
              <div className="mt-0.5 text-[10px] text-emerald-400">
                {spxData?.regime === "NEGATIVE_GAMMA"
                  ? "Short Gamma Expansion"
                  : "Long Gamma Mean-Rev"}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3">
              <div className="text-[10px] text-slate-400">AGGREGATE NET γ</div>
              <div
                className={`mt-1 text-2xl font-bold ${
                  (spxData?.sumGexVol ?? 1) >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {spxData ? formatCompactNumber(spxData.sumGexVol) : "+1.42B"}
              </div>
              <div className="mt-0.5 text-[10px] text-sky-400">
                Zero Flip: {spxData ? spxData.majors.zeroGamma.toFixed(2) : "6032.50"}
              </div>
            </div>
          </div>

          {/* Animated SVG Gamma Wave Poster */}
          <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.07] bg-[#04060a] p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400">
              <span>DEALER HEDGING SURFACE</span>
              <span className="text-sky-300">0γ INFLECTION</span>
            </div>
            <svg viewBox="0 0 360 90" className="h-20 w-full overflow-visible">
              <defs>
                <linearGradient id="posterWave" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="48%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
                <linearGradient id="posterArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(29,155,240,0.28)" />
                  <stop offset="100%" stopColor="rgba(29,155,240,0)" />
                </linearGradient>
              </defs>
              <line
                x1="0"
                x2="360"
                y1="45"
                y2="45"
                stroke="#1e293b"
                strokeDasharray="4 4"
              />
              <motion.path
                d="M0,70 C40,68 70,58 110,55 C150,52 175,45 205,34 C245,20 295,12 360,18 L360,90 L0,90 Z"
                fill="url(#posterArea)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1 }}
              />
              <motion.path
                d="M0,70 C40,68 70,58 110,55 C150,52 175,45 205,34 C245,20 295,12 360,18"
                fill="none"
                stroke="url(#posterWave)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.6, ease: "easeOut" }}
              />
              {/* Pulsing Zero Gamma Node */}
              <motion.circle
                cx="180"
                cy="45"
                r="5"
                fill="#38bdf8"
                animate={{ scale: [1, 1.5, 1], opacity: [1, 0.4, 1] }}
                transition={{ duration: 2.2, repeat: Infinity }}
              />
            </svg>
          </div>

          {/* Animated Strike Exposure Bars (reserved height prevents hero layout shift) */}
          <div className="mt-4 min-h-[192px] space-y-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>LIVE STRIKE LADDER</span>
              <span>PW {spxData?.majors.putWall ?? 6015} • CW {spxData?.majors.callWall ?? 6065}</span>
            </div>

            {previewStrikes.length === 0 &&
              Array.from({ length: 7 }).map((_, idx) => (
                <div
                  key={`skel-${idx}`}
                  className="grid h-[16.5px] grid-cols-[50px_1fr_54px] items-center gap-2"
                >
                  <span className="h-2.5 w-9 rounded bg-white/[0.05]" />
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.04]" />
                  <span className="ml-auto h-2.5 w-10 rounded bg-white/[0.05]" />
                </div>
              ))}

            {previewStrikes.map((s, idx) => {
              const pct = Math.min(100, (Math.abs(s.netGexVol) / maxAbs) * 100);
              const pos = s.netGexVol >= 0;
              return (
                <div
                  key={s.strike}
                  className="grid grid-cols-[50px_1fr_54px] items-center gap-2 text-[11px]"
                >
                  <span className="text-slate-300">{s.strike}</span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.04]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{
                        duration: 0.7,
                        delay: idx * 0.06,
                        ease: "easeOut",
                      }}
                      className={`h-full rounded-full ${
                        pos
                          ? "bg-gradient-to-r from-emerald-500 to-teal-300"
                          : "bg-gradient-to-r from-rose-600 to-pink-400"
                      }`}
                    />
                  </div>
                  <span
                    className={`text-right ${
                      pos ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {formatCompactNumber(s.netGexVol)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* CTA inside Poster */}
          <Link
            href={`/classic?ticker=${encodeURIComponent(selectedTicker)}`}
            className="group/btn mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-gradient-to-r from-[#1d9bf0]/25 to-blue-600/25 py-2.5 text-xs font-bold text-white transition hover:border-sky-300 hover:from-[#1d9bf0]/40 hover:to-blue-600/40"
          >
            <Shield className="h-3.5 w-3.5 text-sky-300" />
            <span>OPEN {selectedTicker} IN TERMINAL</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
