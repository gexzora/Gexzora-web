"use client";

import React from "react";
import { motion } from "framer-motion";
import type { IndicatorProduct } from "@/lib/indicators-catalog";
import GexzoraProfilePreview from "./GexzoraProfilePreview";

interface IndicatorVisualPreviewProps {
  product: IndicatorProduct;
  compact?: boolean;
}

function DealerWallsPreview({
  platform,
  compact,
}: {
  platform: string;
  compact: boolean;
}) {
  const candles = [
    { x: 14, h: 24, y: 54, up: true },
    { x: 30, h: 20, y: 46, up: true },
    { x: 46, h: 16, y: 38, up: false },
    { x: 62, h: 22, y: 42, up: true },
    { x: 78, h: 26, y: 26, up: true },
    { x: 94, h: 18, y: 24, up: false },
    { x: 110, h: 20, y: 30, up: true },
    { x: 126, h: 16, y: 20, up: true },
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#050811] ${
        compact ? "p-3.5" : "p-6"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(16,185,129,0.12),transparent_60%)]" />
      <div className="relative flex items-center justify-between gap-2 pb-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
          {platform} • DEALER WALLS
        </span>
        <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-sky-300">
          SPX → ES BASIS
        </span>
      </div>

      <div className={`relative ${compact ? "h-28" : "h-48"} w-full`}>
        {/* Call Wall */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.55 }}
          style={{ transformOrigin: "left center" }}
          className="absolute inset-x-0 top-3 flex items-center justify-between border-t border-dashed border-emerald-400/80"
        >
          <span className="mt-0.5 font-mono text-[9px] font-bold text-emerald-300">
            CALL WALL
          </span>
          <span className="mt-0.5 rounded bg-emerald-500/15 px-1.5 font-mono text-[9px] text-emerald-300">
            +γ CEILING
          </span>
        </motion.div>

        {/* Zero Flip */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.55, delay: 0.12 }}
          style={{ transformOrigin: "left center" }}
          className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-between border-t border-dotted border-sky-400/80"
        >
          <span className="mt-0.5 font-mono text-[9px] font-bold text-sky-300">
            ZERO FLIP (0γ)
          </span>
        </motion.div>

        {/* Put Wall */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.55, delay: 0.2 }}
          style={{ transformOrigin: "left center" }}
          className="absolute inset-x-0 bottom-3 flex items-center justify-between border-t border-dashed border-rose-400/80"
        >
          <span className="-mt-4 font-mono text-[9px] font-bold text-rose-300">
            PUT WALL
          </span>
          <span className="-mt-4 rounded bg-rose-500/15 px-1.5 font-mono text-[9px] text-rose-300">
            -γ FLOOR
          </span>
        </motion.div>

        {/* Animated Price Candles */}
        <div className="relative flex h-full items-center justify-center gap-2.5 px-8">
          {candles.map((c, i) => (
            <motion.div
              key={i}
              initial={{ scaleY: 0, opacity: 0 }}
              whileInView={{ scaleY: 1, opacity: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.35, delay: 0.15 + i * 0.04 }}
              className={`w-2 rounded-sm ${
                c.up ? "bg-emerald-400/85" : "bg-rose-400/85"
              }`}
              style={{
                height: `${compact ? c.h * 0.9 : c.h * 1.45}px`,
                transform: `translateY(${(c.y - 40) * (compact ? 0.35 : 0.6)}px)`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function FootprintPreview({ compact }: { compact: boolean }) {
  const rows = [
    { bid: "142", ask: "418", imb: "ask" },
    { bid: "210", ask: "684", imb: "ask" },
    { bid: "590", ask: "185", imb: "bid" },
    { bid: "340", ask: "312", imb: "none" },
    { bid: "725", ask: "140", imb: "bid" },
  ];
  const visible = compact ? rows.slice(0, 4) : rows;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#050811] ${
        compact ? "p-3.5" : "p-6"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(29,155,240,0.14),transparent_60%)]" />
      <div className="relative flex items-center justify-between gap-2 pb-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
          ATAS • FOOTPRINT & BIG TRADES
        </span>
        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
          IMBALANCE + SWEEPS
        </span>
      </div>

      <div className="relative space-y-1.5 font-mono text-[10px]">
        {visible.map((r, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.3, delay: i * 0.06 }}
            className="grid grid-cols-12 items-center gap-1.5"
          >
            <div
              className={`col-span-5 rounded px-2 py-1 text-right ${
                r.imb === "bid"
                  ? "border border-rose-500/40 bg-rose-500/20 font-bold text-rose-200"
                  : "bg-white/[0.03] text-slate-400"
              }`}
            >
              {r.bid}
            </div>
            <div className="col-span-2 flex justify-center">
              {r.imb !== "none" ? (
                <motion.span
                  animate={{ scale: [1, 1.28, 1] }}
                  transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.3 }}
                  className={`h-2.5 w-2.5 rounded-full ${
                    r.imb === "ask"
                      ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                      : "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]"
                  }`}
                />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
              )}
            </div>
            <div
              className={`col-span-5 rounded px-2 py-1 text-left ${
                r.imb === "ask"
                  ? "border border-emerald-500/40 bg-emerald-500/20 font-bold text-emerald-200"
                  : "bg-white/[0.03] text-slate-400"
              }`}
            >
              {r.ask}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function HeatmapPreview({ compact }: { compact: boolean }) {
  const bands = [
    { label: "6025", depth: 86, tone: "bg-amber-400/45 border-amber-400/50" },
    { label: "6020", depth: 44, tone: "bg-sky-500/25 border-sky-400/30" },
    { label: "6015", depth: 62, tone: "bg-cyan-400/35 border-cyan-400/45", bubble: "BUY 240" },
    { label: "6010", depth: 34, tone: "bg-sky-500/20 border-sky-400/25" },
    { label: "6005", depth: 92, tone: "bg-rose-500/40 border-rose-400/55", bubble: "ABSORB" },
  ];
  const visible = compact ? bands.slice(0, 4) : bands;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#050811] ${
        compact ? "p-3.5" : "p-6"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_50%,rgba(245,158,11,0.12),transparent_60%)]" />
      <div className="relative flex items-center justify-between gap-2 pb-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
          NT8 • DOM LIQUIDITY HEATMAP
        </span>
        <span className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-amber-300">
          L2 DEPTH + PRINTS
        </span>
      </div>

      <div className="relative space-y-2">
        {visible.map((b, i) => (
          <div key={b.label} className="flex items-center gap-2 font-mono text-[10px]">
            <span className="w-9 text-slate-400">{b.label}</span>
            <div className="relative flex-1 overflow-hidden rounded bg-white/[0.03] p-0.5">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                style={{ width: `${b.depth}%`, transformOrigin: "left center" }}
                className={`h-4 rounded-sm border ${b.tone}`}
              />
              {b.bubble && (
                <motion.span
                  animate={{ opacity: [0.75, 1, 0.75] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute right-2 top-0.5 rounded bg-[#030407]/85 px-1.5 text-[9px] font-bold text-white"
                >
                  {b.bubble}
                </motion.span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StrategyRegimePreview({ compact }: { compact: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#050811] ${
        compact ? "p-3.5" : "p-6"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(56,189,248,0.16),transparent_60%)]" />
      <div className="relative flex items-center justify-between gap-2 pb-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
          ALGO • GAMMA REGIME ENGINE
        </span>
        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
          SIM & LIVE READY
        </span>
      </div>

      <svg
        viewBox="0 0 260 90"
        className={`w-full ${compact ? "h-24" : "h-40"}`}
        fill="none"
      >
        <defs>
          <linearGradient id="algoCurve" x1="0" y1="0" x2="260" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#1d9bf0" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <line x1="0" y1="70" x2="260" y2="70" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
        <line x1="0" y1="40" x2="260" y2="40" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
        <motion.path
          d="M 8 74 Q 42 68 72 52 T 136 42 T 196 24 T 250 14"
          stroke="url(#algoCurve)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        />
        {[
          { cx: 72, cy: 52, color: "#38bdf8" },
          { cx: 136, cy: 42, color: "#fbbf24" },
          { cx: 196, cy: 24, color: "#34d399" },
        ].map((pt, idx) => (
          <motion.circle
            key={idx}
            cx={pt.cx}
            cy={pt.cy}
            r="4"
            fill={pt.color}
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.3, delay: 0.4 + idx * 0.15 }}
          />
        ))}
      </svg>
    </div>
  );
}

export default function IndicatorVisualPreview({
  product,
  compact = false,
}: IndicatorVisualPreviewProps) {
  if (
    product.visualPreview === "gexzora-profile" ||
    product.slug === "gexzora-profile"
  ) {
    return <GexzoraProfilePreview compact={compact} />;
  }

  if (product.slug === "orderflow-footprint-suite") {
    return <FootprintPreview compact={compact} />;
  }

  if (product.slug === "liquidity-heatmap-big-trades-nt8") {
    return <HeatmapPreview compact={compact} />;
  }

  if (product.slug === "session-regime-execution") {
    return <StrategyRegimePreview compact={compact} />;
  }

  return (
    <DealerWallsPreview
      platform={product.platformLabel.toUpperCase()}
      compact={compact}
    />
  );
}
