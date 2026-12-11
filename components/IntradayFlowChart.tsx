"use client";

import React, { useState } from "react";
import type { IntradayFlowPoint } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

interface IntradayFlowChartProps {
  points: IntradayFlowPoint[];
  ticker: string;
}

export default function IntradayFlowChart({
  points,
  ticker,
}: IntradayFlowChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!points.length) {
    return (
      <div className="flex h-full items-center justify-center bg-[#040508] text-xs text-slate-500">
        Intraday GEX flow disabled or awaiting ticks.
      </div>
    );
  }

  const width = 940;
  const height = 190;
  const padL = 56;
  const padR = 56;
  const padT = 14;
  const padB = 24;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const spots = points.map((p) => p.close ?? p.spot);
  const gexVals = points.map((p) => p.netGexVol);

  const minSpot = Math.min(...spots);
  const maxSpot = Math.max(...spots);
  const spotSpan = Math.max(0.01, maxSpot - minSpot);

  const minGex = Math.min(...gexVals);
  const maxGex = Math.max(...gexVals);
  const gexSpan = Math.max(1, maxGex - minGex);

  const xFor = (i: number) =>
    padL +
    (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const ySpot = (v: number) =>
    padT + innerH - ((v - minSpot) / spotSpan) * innerH;
  const yGex = (v: number) => padT + innerH - ((v - minGex) / gexSpan) * innerH;

  const spotPath = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${ySpot(p.close ?? p.spot).toFixed(1)}`
    )
    .join(" ");

  const gexPath = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yGex(p.netGexVol).toFixed(1)}`
    )
    .join(" ");

  const activePoint =
    hoverIdx !== null && points[hoverIdx]
      ? points[hoverIdx]
      : points[points.length - 1];

  return (
    <div className="flex h-full flex-col bg-[#040508]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171c26] bg-[#080a0f] px-3 py-1 font-mono text-[10px] tabular-nums">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-[2px] w-3 bg-amber-400" />
            {ticker} Spot
          </span>
          <span className="flex items-center gap-1.5 text-sky-400">
            <span className="h-[2px] w-3 bg-[#1d9bf0]" />
            Cumulative Net γ (TIDE)
          </span>
          <span className="text-slate-500">Hedging Impulse</span>
        </div>
        <div className="flex items-center gap-3 text-slate-300">
          <span className="text-slate-500">{activePoint.timeLabel}</span>
          <span className="text-amber-300">
            Spot: {(activePoint.close ?? activePoint.spot).toFixed(2)}
          </span>
          <span
            className={
              activePoint.netGexVol >= 0 ? "text-emerald-400" : "text-rose-400"
            }
          >
            Net γ: {formatCompactNumber(activePoint.netGexVol)}
          </span>
          <span
            className={
              activePoint.tidePressure >= 0 ? "text-sky-300" : "text-rose-300"
            }
          >
            Impulse: {activePoint.tidePressure > 0 ? "+" : ""}
            {activePoint.tidePressure}
          </span>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full select-none"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {[0, 0.33, 0.66, 1].map((frac) => {
            const y = padT + frac * innerH;
            return (
              <line
                key={frac}
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="#10141e"
                strokeWidth={1}
              />
            );
          })}

          {points.map((p, i) => {
            const barH = Math.min(28, Math.abs(p.tidePressure) * 0.42);
            const x = xFor(i);
            return (
              <rect
                key={`bar_${i}`}
                x={x - 3}
                y={height - padB - barH}
                width={6}
                height={barH}
                fill={
                  p.tidePressure >= 0
                    ? "rgba(29, 155, 240, 0.38)"
                    : "rgba(244, 63, 94, 0.38)"
                }
              />
            );
          })}

          <path
            d={gexPath}
            fill="none"
            stroke="#1d9bf0"
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
          <path
            d={spotPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />

          <text
            x={padL - 6}
            y={padT + 8}
            textAnchor="end"
            fill="#f59e0b"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {maxSpot.toFixed(1)}
          </text>
          <text
            x={padL - 6}
            y={height - padB}
            textAnchor="end"
            fill="#f59e0b"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {minSpot.toFixed(1)}
          </text>

          <text
            x={width - padR + 6}
            y={padT + 8}
            fill="#38bdf8"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {formatCompactNumber(maxGex)}
          </text>
          <text
            x={width - padR + 6}
            y={height - padB}
            fill="#38bdf8"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {formatCompactNumber(minGex)}
          </text>

          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const idx = Math.min(
              points.length - 1,
              Math.floor(frac * Math.max(0, points.length - 1))
            );
            return (
              <text
                key={`t_${frac}`}
                x={xFor(idx)}
                y={height - 6}
                textAnchor="middle"
                fill="#475569"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                {points[idx]?.timeLabel}
              </text>
            );
          })}

          {hoverIdx !== null && points[hoverIdx] && (
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={padT}
              y2={height - padB}
              stroke="#475569"
              strokeDasharray="3 3"
            />
          )}

          {points.map((_, i) => (
            <rect
              key={`hit_${i}`}
              x={xFor(i) - innerW / Math.max(1, points.length) / 2}
              y={padT}
              width={innerW / Math.max(1, points.length)}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
