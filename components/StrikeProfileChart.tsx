"use client";

import React, { useMemo, useState } from "react";
import { BellPlus, Crosshair } from "lucide-react";
import type { MajorLevels, StrikeData } from "@/lib/types";

export type StrikeMetricView =
  | "gex_vol"
  | "gex_oi"
  | "net_gex"
  | "dex"
  | "vanna"
  | "charm";

interface StrikeProfileChartProps {
  strikes: StrikeData[];
  spot: number;
  majors: MajorLevels;
  metric: StrikeMetricView;
  basis?: number;
  multiplier?: number;
  onHoverStrike?: (strike: StrikeData | null) => void;
  onSelectStrikeAlert?: (strikePrice: number) => void;
}

export function formatCompactNumber(val: number): string {
  const abs = Math.abs(val);
  if (abs < 0.005) return "0";
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  if (abs >= 100) return `${sign}${abs.toFixed(0)}`;
  return `${sign}${abs.toFixed(1)}`;
}

export default function StrikeProfileChart({
  strikes,
  spot,
  majors,
  metric,
  basis = 0,
  multiplier = 1,
  onHoverStrike,
  onSelectStrikeAlert,
}: StrikeProfileChartProps) {
  const [hovered, setHovered] = useState<StrikeData | null>(null);
  const [strikeWindow, setStrikeWindow] = useState<number>(20);

  // If premarket Today Volume is empty while Open Interest has real bars, fall back gracefully
  const effectiveMetric: StrikeMetricView = useMemo(() => {
    if (metric !== "gex_vol") return metric;
    const hasVol = strikes.some((s) => Math.abs(s.netGexVol) >= 0.01);
    const hasOi = strikes.some((s) => Math.abs(s.netGexOi) >= 0.01);
    if (!hasVol && hasOi) return "gex_oi";
    return metric;
  }, [metric, strikes]);

  const ordered = useMemo(() => {
    const sorted = [...strikes].sort((a, b) => b.strike - a.strike);
    if (!strikeWindow || sorted.length <= strikeWindow) return sorted;
    const spotIdx = sorted.reduce(
      (best, cur, idx) =>
        Math.abs(cur.strike - spot) < Math.abs(sorted[best].strike - spot)
          ? idx
          : best,
      0
    );
    const half = Math.floor(strikeWindow / 2);
    const start = Math.max(0, spotIdx - half);
    return sorted.slice(start, start + strikeWindow);
  }, [strikes, strikeWindow, spot]);

  const { maxAbsValue, maxOiBackdrop } = useMemo(() => {
    let maxVal = 0.1;
    let maxOi = 0.1;
    for (const s of ordered) {
      maxOi = Math.max(maxOi, Math.abs(s.callGexOi), Math.abs(s.putGexOi));
      if (effectiveMetric === "gex_vol") {
        maxVal = Math.max(maxVal, Math.abs(s.callGexVol), Math.abs(s.putGexVol));
      } else if (effectiveMetric === "gex_oi") {
        maxVal = Math.max(maxVal, Math.abs(s.callGexOi), Math.abs(s.putGexOi));
      } else if (effectiveMetric === "net_gex") {
        maxVal = Math.max(maxVal, Math.abs(s.netGexVol));
      } else if (effectiveMetric === "dex") {
        maxVal = Math.max(maxVal, Math.abs(s.dex));
      } else if (effectiveMetric === "vanna") {
        maxVal = Math.max(maxVal, Math.abs(s.vanna));
      } else if (effectiveMetric === "charm") {
        maxVal = Math.max(maxVal, Math.abs(s.charm));
      }
    }
    return { maxAbsValue: maxVal, maxOiBackdrop: maxOi };
  }, [ordered, effectiveMetric]);

  const closestSpotStrike = useMemo(() => {
    if (!ordered.length) return 0;
    return ordered.reduce((prev, curr) =>
      Math.abs(curr.strike - spot) < Math.abs(prev.strike - spot) ? curr : prev
    ).strike;
  }, [ordered, spot]);

  if (!ordered.length) {
    return (
      <div className="flex h-64 items-center justify-center bg-[#04060b] text-xs text-slate-500">
        Loading strike levels...
      </div>
    );
  }

  const strikeStep =
    ordered.length > 1 ? Math.abs(ordered[0].strike - ordered[1].strike) : 1;

  const fmtStrike = (s: number) =>
    multiplier !== 1 || basis !== 0
      ? (s * multiplier + basis).toFixed(2)
      : String(s);

  return (
    <div className="flex h-full flex-col bg-[#04060b] select-none">
      {/* Slim Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#070a11] px-3 py-1.5 text-[10px] font-mono">
        <div className="flex items-center gap-2 text-slate-400">
          <span className="font-semibold text-rose-400">PUTS (-)</span>
          <span className="text-slate-600">|</span>
          <span className="font-bold text-slate-200">STRIKE</span>
          <span className="text-slate-600">|</span>
          <span className="font-semibold text-emerald-400">CALLS (+)</span>
        </div>

        <div className="flex items-center gap-1.5">
          {strikeWindow === 0 && (
            <button
              onClick={() => setStrikeWindow(20)}
              className="inline-flex items-center gap-1 rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[9px] text-sky-300"
            >
              <Crosshair className="h-2.5 w-2.5" />
              Center
            </button>
          )}
          <div className="flex rounded border border-white/10 bg-[#05070b] text-[10px]">
            {[
              { w: 12, label: "Near" },
              { w: 20, label: "Mid" },
              { w: 0, label: "All" },
            ].map((opt, idx) => (
              <button
                key={opt.label}
                onClick={() => setStrikeWindow(opt.w)}
                className={`${idx > 0 ? "border-l border-white/10" : ""} px-2 py-0.5 ${
                  strikeWindow === opt.w
                    ? "bg-[#1d9bf0]/25 font-bold text-sky-300"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Strike Bars */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1.5 font-mono tabular-nums">
        {ordered.map((row) => {
          const isSpot = row.strike === closestSpotStrike;
          const isCallWall = majors.callWall > 0 && row.strike === majors.callWall;
          const isPutWall = majors.putWall > 0 && row.strike === majors.putWall;
          const isZeroGamma =
            majors.zeroGamma > 0 &&
            Math.abs(row.strike - majors.zeroGamma) <= strikeStep * 0.55;

          let leftVal = 0;
          let rightVal = 0;
          let netDisplay = 0;

          if (effectiveMetric === "gex_vol") {
            leftVal = Math.abs(row.putGexVol);
            rightVal = Math.max(0, row.callGexVol);
            netDisplay = row.netGexVol;
          } else if (effectiveMetric === "gex_oi") {
            leftVal = Math.abs(row.putGexOi);
            rightVal = Math.max(0, row.callGexOi);
            netDisplay = row.netGexOi;
          } else {
            const single =
              effectiveMetric === "net_gex"
                ? row.netGexVol
                : effectiveMetric === "dex"
                ? row.dex
                : effectiveMetric === "vanna"
                ? row.vanna
                : row.charm;
            leftVal = single < 0 ? Math.abs(single) : 0;
            rightVal = single > 0 ? single : 0;
            netDisplay = single;
          }

          const leftPct = Math.min(100, (leftVal / maxAbsValue) * 100);
          const rightPct = Math.min(100, (rightVal / maxAbsValue) * 100);

          const leftOiPct =
            effectiveMetric === "gex_vol"
              ? Math.min(100, (Math.abs(row.putGexOi) / maxOiBackdrop) * 100)
              : 0;
          const rightOiPct =
            effectiveMetric === "gex_vol"
              ? Math.min(100, (Math.max(0, row.callGexOi) / maxOiBackdrop) * 100)
              : 0;

          return (
            <div
              key={row.strike}
              onMouseEnter={() => {
                setHovered(row);
                onHoverStrike?.(row);
              }}
              onMouseLeave={() => {
                setHovered(null);
                onHoverStrike?.(null);
              }}
              onClick={() => onSelectStrikeAlert?.(Number(fmtStrike(row.strike)))}
              title={
                onSelectStrikeAlert
                  ? `Tap to set an alert at ${fmtStrike(row.strike)}`
                  : undefined
              }
              className={`group grid cursor-pointer grid-cols-[1fr_84px_1fr_54px] items-center gap-1.5 rounded border-b border-white/[0.03] px-1 py-[3.5px] text-[11px] transition-colors ${
                isSpot
                  ? "bg-amber-500/15 ring-1 ring-inset ring-amber-400/50"
                  : isCallWall
                  ? "bg-emerald-500/[0.08]"
                  : isPutWall
                  ? "bg-rose-500/[0.08]"
                  : "hover:bg-white/[0.04]"
              }`}
            >
              {/* Left Red Bar */}
              <div className="relative flex h-4 items-center justify-end rounded-l bg-[#070a11]">
                {leftOiPct > 0 && (
                  <div
                    className="absolute bottom-0 right-0 top-0 rounded-l bg-rose-500/20"
                    style={{ width: `${leftOiPct}%` }}
                  />
                )}
                <div
                  className="relative z-10 h-2.5 rounded-l bg-[#f43f5e] transition-all duration-200"
                  style={{ width: `${leftPct}%` }}
                />
              </div>

              {/* Strike Price + Clean Badge */}
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold">
                <span
                  className={
                    isSpot
                      ? "text-amber-300"
                      : isCallWall
                      ? "text-emerald-300"
                      : isPutWall
                      ? "text-rose-300"
                      : isZeroGamma
                      ? "text-sky-300"
                      : "text-slate-300"
                  }
                >
                  {fmtStrike(row.strike)}
                </span>
                {isCallWall && (
                  <span className="rounded bg-emerald-500/20 px-1 text-[8px] font-bold text-emerald-300">
                    CW
                  </span>
                )}
                {isPutWall && (
                  <span className="rounded bg-rose-500/20 px-1 text-[8px] font-bold text-rose-300">
                    PW
                  </span>
                )}
                {isZeroGamma && !isCallWall && !isPutWall && (
                  <span className="rounded bg-sky-500/20 px-1 text-[8px] font-bold text-sky-300">
                    0γ
                  </span>
                )}
                {onSelectStrikeAlert && (
                  <BellPlus className="hidden h-2.5 w-2.5 text-sky-400 group-hover:inline" />
                )}
              </div>

              {/* Right Green / Blue Bar */}
              <div className="relative flex h-4 items-center justify-start rounded-r bg-[#070a11]">
                {rightOiPct > 0 && (
                  <div
                    className="absolute bottom-0 left-0 top-0 rounded-r bg-emerald-500/20"
                    style={{ width: `${rightOiPct}%` }}
                  />
                )}
                <div
                  className={`relative z-10 h-2.5 rounded-r transition-all duration-200 ${
                    effectiveMetric === "gex_vol" || effectiveMetric === "gex_oi"
                      ? "bg-[#10b981]"
                      : "bg-[#1d9bf0]"
                  }`}
                  style={{ width: `${rightPct}%` }}
                />
              </div>

              {/* Net Readout */}
              <div
                className={`text-right text-[10px] font-semibold ${
                  Math.abs(netDisplay) < 0.005
                    ? "text-slate-600"
                    : netDisplay > 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {Math.abs(netDisplay) < 0.005
                  ? "—"
                  : formatCompactNumber(netDisplay)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Simple Readout */}
      <div className="flex min-h-[28px] flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-[#070a11] px-3 py-1 font-mono text-[10px] tabular-nums">
        {hovered ? (
          <>
            <span className="font-semibold text-sky-300">
              {fmtStrike(hovered.strike)} (
              {(((hovered.strike - spot) / Math.max(1, spot)) * 100).toFixed(2)}
              %)
            </span>
            <span className="text-slate-300">
              Today: {formatCompactNumber(hovered.netGexVol)} • Open:{" "}
              {formatCompactNumber(hovered.netGexOi)}
            </span>
          </>
        ) : (
          <span className="text-slate-500">
            {effectiveMetric === "gex_oi" && metric === "gex_vol"
              ? "Showing Open Positions (no intraday volume yet)"
              : "Tap any row to set price alert • CW=Ceiling • PW=Floor"}
          </span>
        )}
      </div>
    </div>
  );
}
