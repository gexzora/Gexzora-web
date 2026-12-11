"use client";

import React, { useState } from "react";
import type { IntradayFlowPoint } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

interface OrderflowSubplotsProps {
  points: IntradayFlowPoint[];
  ticker: string;
  futuresSymbol?: string;
  basis?: number;
  multiplier?: number;
  showFutures?: boolean;
  replayIndex?: number | null;
}

export default function OrderflowSubplots({
  points,
  ticker,
  futuresSymbol,
  basis = 0,
  multiplier = 1,
  showFutures = false,
  replayIndex = null,
}: OrderflowSubplotsProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!points.length) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-white/10 bg-[#070a10] text-sm text-slate-400">
        Waiting for live option flow updates...
      </div>
    );
  }

  const maxVisibleIdx =
    replayIndex !== null
      ? Math.max(0, Math.min(points.length - 1, replayIndex))
      : points.length - 1;

  const activeIdx =
    hoverIdx !== null && hoverIdx <= maxVisibleIdx ? hoverIdx : maxVisibleIdx;
  const active = points[activeIdx] || points[points.length - 1];

  const displayPx = (p: number) =>
    showFutures && futuresSymbol
      ? (p * multiplier + basis).toFixed(2)
      : p.toFixed(2);

  const width = 900;
  const padL = 62;
  const padR = 42;
  const innerW = width - padL - padR;

  const xFor = (i: number) =>
    padL +
    (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);

  // Helper to render clean bar histogram subplot with playback support
  const renderBarSubplot = (
    title: string,
    subtitle: string,
    values: number[],
    currentVal: number,
    posColor: string,
    negColor: string
  ) => {
    const h = 135;
    const pT = 14;
    const pB = 22;
    const iH = h - pT - pB;
    const midY = pT + iH / 2;
    const maxAbs = Math.max(1, ...values.map((v) => Math.abs(v)));
    const barW = Math.max(5, Math.min(14, (innerW / values.length) * 0.65));

    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">{title}</h3>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="text-slate-400">{active.timeLabel}</span>
            <span
              className={`rounded-md px-2 py-0.5 font-bold ${
                currentVal >= 0
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-rose-500/15 text-rose-300"
              }`}
            >
              {currentVal >= 0 ? "+" : ""}
              {formatCompactNumber(currentVal)}
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${width} ${h}`}
          className="h-32 w-full select-none"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <line
            x1={padL}
            x2={width - padR}
            y1={midY}
            y2={midY}
            stroke="#1e293b"
            strokeWidth={1}
          />
          <text
            x={padL - 8}
            y={pT + 8}
            textAnchor="end"
            fill="#64748b"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            +{formatCompactNumber(maxAbs)}
          </text>
          <text
            x={padL - 8}
            y={h - pB}
            textAnchor="end"
            fill="#64748b"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            -{formatCompactNumber(maxAbs)}
          </text>

          {values.map((val, i) => {
            const barH = (Math.abs(val) / maxAbs) * (iH / 2 - 4);
            const y = val >= 0 ? midY - barH : midY;
            const isFuture = replayIndex !== null && i > replayIndex;
            return (
              <rect
                key={i}
                x={xFor(i) - barW / 2}
                y={y}
                width={barW}
                height={Math.max(1.5, barH)}
                rx={1.5}
                fill={val >= 0 ? posColor : negColor}
                opacity={isFuture ? 0.14 : activeIdx === i ? 1 : 0.85}
              />
            );
          })}

          {replayIndex !== null && (
            <line
              x1={xFor(maxVisibleIdx)}
              x2={xFor(maxVisibleIdx)}
              y1={pT}
              y2={h - pB}
              stroke="#f59e0b"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
          )}

          {hoverIdx !== null && (
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pT}
              y2={h - pB}
              stroke="#94a3b8"
              strokeDasharray="3 3"
            />
          )}

          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const idx = Math.min(
              points.length - 1,
              Math.floor(frac * Math.max(0, points.length - 1))
            );
            return (
              <text
                key={frac}
                x={xFor(idx)}
                y={h - 5}
                textAnchor={frac === 1 ? "end" : frac === 0 ? "start" : "middle"}
                fill="#475569"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {points[idx]?.timeLabel}
              </text>
            );
          })}

          {points.map((_, i) => (
            <rect
              key={`h_${i}`}
              x={xFor(i) - innerW / Math.max(1, points.length) / 2}
              y={0}
              width={innerW / Math.max(1, points.length)}
              height={h}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          ))}
        </svg>
      </div>
    );
  };

  // Line Chart Subplot for Price + Cumulative Option Flow (Agg DEX)
  const renderCumulativeChart = () => {
    const h = 170;
    const pT = 16;
    const pB = 24;
    const iH = h - pT - pB;

    const spots = points.map((p) => p.close ?? p.spot);
    const dexSeries = points.map((p) => p.aggDex);
    const minS = Math.min(...spots);
    const maxS = Math.max(...spots);
    const spanS = Math.max(0.01, maxS - minS);
    const minD = Math.min(...dexSeries);
    const maxD = Math.max(...dexSeries);
    const spanD = Math.max(1, maxD - minD);

    const yS = (v: number) => pT + iH - ((v - minS) / spanS) * iH;
    const yD = (v: number) => pT + iH - ((v - minD) / spanD) * iH;

    const visibleSlice = points.slice(0, maxVisibleIdx + 1);
    const pathS = visibleSlice
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yS(p.close ?? p.spot).toFixed(1)}`
      )
      .join(" ");
    const pathD = visibleSlice
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yD(p.aggDex).toFixed(1)}`
      )
      .join(" ");

    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Price vs. Total Option Money Flow (Agg DEX)
            </h3>
            <p className="text-xs text-slate-400">
              Yellow = Price • Blue = Big Option Buying/Selling Trend. When both move together, the trend has strong backing.
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-amber-300">
              ● {showFutures && futuresSymbol ? futuresSymbol : ticker}:{" "}
              {displayPx(active.close ?? active.spot)}
            </span>
            <span className="text-sky-300">
              ● Flow: {formatCompactNumber(active.aggDex)}
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${width} ${h}`}
          className="h-40 w-full select-none"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {[0, 0.5, 1].map((frac) => (
            <line
              key={frac}
              x1={padL}
              x2={width - padR}
              y1={pT + frac * iH}
              y2={pT + frac * iH}
              stroke="#141a26"
            />
          ))}

          <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth={2} />
          <path d={pathS} fill="none" stroke="#fbbf24" strokeWidth={2} />

          <text
            x={padL - 8}
            y={pT + 8}
            textAnchor="end"
            fill="#fbbf24"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            {displayPx(maxS)}
          </text>
          <text
            x={padL - 8}
            y={h - pB}
            textAnchor="end"
            fill="#fbbf24"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            {displayPx(minS)}
          </text>

          {replayIndex !== null && (
            <line
              x1={xFor(maxVisibleIdx)}
              x2={xFor(maxVisibleIdx)}
              y1={pT}
              y2={h - pB}
              stroke="#f59e0b"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
          )}

          {hoverIdx !== null && (
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pT}
              y2={h - pB}
              stroke="#94a3b8"
              strokeDasharray="3 3"
            />
          )}

          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const idx = Math.min(
              points.length - 1,
              Math.floor(frac * Math.max(0, points.length - 1))
            );
            return (
              <text
                key={frac}
                x={xFor(idx)}
                y={h - 5}
                textAnchor={frac === 1 ? "end" : frac === 0 ? "start" : "middle"}
                fill="#475569"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {points[idx]?.timeLabel}
              </text>
            );
          })}

          {points.map((_, i) => (
            <rect
              key={`hl_${i}`}
              x={xFor(i) - innerW / Math.max(1, points.length) / 2}
              y={0}
              width={innerW / Math.max(1, points.length)}
              height={h}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {renderCumulativeChart()}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {renderBarSubplot(
          "Gamma Speed (GEX Flow)",
          "Green = Dealers adding support (calmer) • Red = Removing support (faster moves)",
          points.map((p) => p.gexFlowDelta),
          active.gexFlowDelta,
          "#10b981",
          "#f43f5e"
        )}
        {renderBarSubplot(
          "Bullish vs. Bearish Option Buying (DEX Flow)",
          "Green = Buyers pushing market up • Red = Sellers pushing market down",
          points.map((p) => p.dexFlow),
          active.dexFlow,
          "#38bdf8",
          "#fb7185"
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {renderBarSubplot(
          "Volatility Flow (Vanna)",
          "Buying or selling kicked off when market fear (VIX / IV) rises or drops",
          points.map((p) => p.vannaFlow),
          active.vannaFlow,
          "#818cf8",
          "#f43f5e"
        )}
        {renderBarSubplot(
          "Time Decay Push (Afternoon Charm)",
          "Automatic buying or selling pressure as today's options lose time value",
          points.map((p) => p.charmFlow),
          active.charmFlow,
          "#fbbf24",
          "#fb7185"
        )}
      </div>
    </div>
  );
}
