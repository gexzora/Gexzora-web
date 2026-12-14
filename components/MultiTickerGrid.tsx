"use client";

import React from "react";
import type { FuturesConversion, StrikeData } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

export interface RadarTickerItem {
  symbol: string;
  name: string;
  category: string;
  featured: boolean;
  source?: "LIVE_GEXBOT" | "DEMO_SIMULATED";
  spot: number;
  zeroGamma: number;
  callWall: number;
  putWall: number;
  sumGexVol: number;
  sumGexOi: number;
  regime: "POSITIVE_GAMMA" | "NEGATIVE_GAMMA" | "NEUTRAL_FLIP";
  strikes: StrikeData[];
  futures?: FuturesConversion;
}

interface MultiTickerGridProps {
  items: RadarTickerItem[];
  activeTicker: string;
  onSelectTicker: (symbol: string) => void;
}

export default function MultiTickerGrid({
  items,
  activeTicker,
  onSelectTicker,
}: MultiTickerGridProps) {
  if (!items.length) {
    return (
      <div className="flex h-64 items-center justify-center bg-[#040508] text-xs text-slate-500">
        Loading market-wide gamma radar...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-px bg-[#171c26] md:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const isSelected = item.symbol === activeTicker;
        const topStrikes = [...item.strikes]
          .sort((a, b) => Math.abs(b.netGexVol) - Math.abs(a.netGexVol))
          .slice(0, 7)
          .sort((a, b) => b.strike - a.strike);
        const maxAbs = Math.max(
          1,
          ...topStrikes.map((s) => Math.abs(s.netGexVol))
        );

        return (
          <div
            key={item.symbol}
            onClick={() => onSelectTicker(item.symbol)}
            className={`cursor-pointer bg-[#05070b] p-3.5 transition-colors hover:bg-[#0b0e16] ${
              isSelected
                ? "ring-1 ring-inset ring-[#1d9bf0] bg-[#090d16]"
                : ""
            }`}
          >
            <div className="flex items-start justify-between border-b border-[#141923] pb-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold tracking-wide text-white">
                    {item.symbol}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {item.category}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-base font-bold text-amber-300 tabular-nums">
                  {item.spot.toFixed(2)}
                </div>
              </div>

              <div className="text-right">
                <span
                  className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    item.regime === "POSITIVE_GAMMA"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : item.regime === "NEGATIVE_GAMMA"
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                      : "border-sky-500/40 bg-sky-500/10 text-sky-300"
                  }`}
                >
                  {item.regime === "POSITIVE_GAMMA"
                    ? "CALM (+γ)"
                    : item.regime === "NEGATIVE_GAMMA"
                    ? "SWINGY (-γ)"
                    : "AT FLIP"}
                </span>
                <div
                  className={`mt-1 font-mono text-xs font-semibold tabular-nums ${
                    item.sumGexVol >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatCompactNumber(item.sumGexVol)}
                </div>
              </div>
            </div>

            <div className="my-2 grid grid-cols-3 gap-px bg-[#171c26] font-mono text-[10px] tabular-nums">
              <div className="bg-[#090c12] px-2 py-1">
                <div className="text-[9px] text-slate-500">FLOOR</div>
                <div className="font-semibold text-rose-400">{item.putWall}</div>
              </div>
              <div className="bg-[#090c12] px-2 py-1">
                <div className="text-[9px] text-slate-500">FLIP LINE</div>
                <div className="font-semibold text-sky-300">{item.zeroGamma}</div>
              </div>
              <div className="bg-[#090c12] px-2 py-1">
                <div className="text-[9px] text-slate-500">CEILING</div>
                <div className="font-semibold text-emerald-400">
                  {item.callWall}
                </div>
              </div>
            </div>

            <div className="space-y-1 font-mono text-[10px] tabular-nums">
              {topStrikes.map((s) => {
                const pct = Math.min(100, (Math.abs(s.netGexVol) / maxAbs) * 100);
                const pos = s.netGexVol >= 0;
                return (
                  <div
                    key={s.strike}
                    className="grid grid-cols-[48px_1fr_48px] items-center gap-2"
                  >
                    <span className="text-slate-400">{s.strike}</span>
                    <div className="h-2 bg-[#0b0e15]">
                      <div
                        className={`h-full ${
                          pos ? "bg-emerald-500/85" : "bg-rose-500/85"
                        }`}
                        style={{ width: `${pct}%` }}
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
          </div>
        );
      })}
    </div>
  );
}
