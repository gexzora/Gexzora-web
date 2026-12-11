"use client";

import React, { useMemo, useState } from "react";
import type {
  FuturesConversion,
  IntradayFlowPoint,
  MajorLevels,
} from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

interface PriceLevelsChartProps {
  ticker: string;
  spot: number;
  majors: MajorLevels;
  points: IntradayFlowPoint[];
  futures?: FuturesConversion;
  showFuturesOverlay?: boolean;
  replayIndex?: number | null;
}

export default function PriceLevelsChart({
  ticker,
  spot,
  majors,
  points,
  futures,
  showFuturesOverlay = false,
  replayIndex = null,
}: PriceLevelsChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [chartStyle, setChartStyle] = useState<"candles" | "line">("candles");

  const visiblePoints = useMemo(() => {
    if (replayIndex === null || !points.length) return points;
    const end = Math.max(1, Math.min(points.length, replayIndex + 1));
    return points.slice(0, end);
  }, [points, replayIndex]);

  const effectiveSpot =
    replayIndex !== null && visiblePoints.length
      ? visiblePoints[visiblePoints.length - 1].close ??
        visiblePoints[visiblePoints.length - 1].spot
      : spot;

  const width = 880;
  const height = 460;
  const padL = 14;
  const padR = 92;
  const padT = 20;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const validCW = majors.callWall > 0 ? majors.callWall : effectiveSpot;
  const validZG = majors.zeroGamma > 0 ? majors.zeroGamma : effectiveSpot;
  const validPW = majors.putWall > 0 ? majors.putWall : effectiveSpot;

  const { minPrice, maxPrice, gridLevels, maxVol } = useMemo(() => {
    const allPrices = [
      effectiveSpot,
      validCW,
      validZG,
      validPW,
      ...visiblePoints.flatMap((p) => [p.high ?? p.spot, p.low ?? p.spot]),
    ].filter((n) => Number.isFinite(n) && n > 0);

    const rawMin = allPrices.length ? Math.min(...allPrices) : effectiveSpot - 10;
    const rawMax = allPrices.length ? Math.max(...allPrices) : effectiveSpot + 10;
    const span = Math.max(2, rawMax - rawMin);
    const pad = span * 0.12;
    const minP = rawMin - pad;
    const maxP = rawMax + pad;

    const steps = 6;
    const grids: number[] = [];
    for (let i = 0; i <= steps; i++) {
      grids.push(minP + ((maxP - minP) * i) / steps);
    }
    const maxV = Math.max(1, ...visiblePoints.map((p) => p.volume ?? 1000));
    return { minPrice: minP, maxPrice: maxP, gridLevels: grids, maxVol: maxV };
  }, [effectiveSpot, validCW, validZG, validPW, visiblePoints]);

  const span = Math.max(0.01, maxPrice - minPrice);
  const yFor = (price: number) =>
    padT + innerH - ((price - minPrice) / span) * innerH;

  // Fill chart cleanly during replay so candles never bunch in a narrow corner
  const slotCount = Math.max(10, visiblePoints.length);
  const xFor = (i: number) => padL + ((i + 0.5) / slotCount) * innerW;

  const candleWidth = Math.max(
    4,
    Math.min(18, (innerW / slotCount) * 0.62)
  );

  const lineD = useMemo(() => {
    if (!visiblePoints.length) return "";
    return visiblePoints
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.close ?? p.spot).toFixed(1)}`
      )
      .join(" ");
  }, [visiblePoints, minPrice, maxPrice, slotCount]);

  const activePoint =
    hoverIdx !== null && visiblePoints[hoverIdx]
      ? visiblePoints[hoverIdx]
      : visiblePoints[visiblePoints.length - 1];

  const basis = futures?.basis ?? 0;
  const formatPrice = (p: number) =>
    showFuturesOverlay && futures ? `${(p + basis).toFixed(2)}` : p.toFixed(2);

  const structuralLines = [
    {
      label: "CEILING • Call Wall (Resistance)",
      price: validCW,
      color: "#10b981",
      bg: "#052e22",
      band: "rgba(16, 185, 129, 0.08)",
    },
    {
      label: "FLIP LINE • Zero Gamma",
      price: validZG,
      color: "#38bdf8",
      bg: "#082f49",
      band: "rgba(56, 189, 248, 0.06)",
    },
    {
      label: "FLOOR • Put Wall (Support)",
      price: validPW,
      color: "#f43f5e",
      bg: "#3b0714",
      band: "rgba(244, 63, 94, 0.08)",
    },
  ];

  return (
    <div className="flex h-full flex-col bg-[#04060b]">
      {/* Slim GEXBot-Style Chart Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#070a11] px-3.5 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span className="font-bold text-white">
            {showFuturesOverlay && futures
              ? `${futures.futuresSymbol} Futures`
              : `${ticker} Spot`}
          </span>
          {replayIndex !== null && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
              REPLAY
            </span>
          )}
          {activePoint && (
            <div className="flex flex-wrap items-center gap-2.5 text-[10px]">
              <span className="text-slate-400">{activePoint.timeLabel}</span>
              <span className="text-slate-500">
                O{" "}
                <span className="text-slate-200">
                  {formatPrice(activePoint.open ?? activePoint.spot)}
                </span>
              </span>
              <span className="text-slate-500">
                H{" "}
                <span className="text-emerald-300">
                  {formatPrice(activePoint.high ?? activePoint.spot)}
                </span>
              </span>
              <span className="text-slate-500">
                L{" "}
                <span className="text-rose-300">
                  {formatPrice(activePoint.low ?? activePoint.spot)}
                </span>
              </span>
              <span className="text-slate-500">
                C{" "}
                <span className="font-bold text-amber-300">
                  {formatPrice(activePoint.close ?? activePoint.spot)}
                </span>
              </span>
              {Math.abs(activePoint.netGexVol) >= 0.01 && (
                <span className="hidden text-slate-500 sm:inline">
                  Net γ{" "}
                  <span
                    className={
                      activePoint.netGexVol >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }
                  >
                    {formatCompactNumber(activePoint.netGexVol)}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-white/10 bg-[#05070b] font-mono text-[10px]">
            <button
              onClick={() => setChartStyle("candles")}
              className={`rounded-l-md px-2.5 py-1 ${
                chartStyle === "candles"
                  ? "bg-[#1d9bf0]/25 font-semibold text-sky-300"
                  : "text-slate-500 hover:text-slate-200"
              }`}
            >
              Candles
            </button>
            <button
              onClick={() => setChartStyle("line")}
              className={`rounded-r-md border-l border-white/10 px-2.5 py-1 ${
                chartStyle === "line"
                  ? "bg-[#1d9bf0]/25 font-semibold text-sky-300"
                  : "text-slate-500 hover:text-slate-200"
              }`}
            >
              Line
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className="relative min-h-[300px] flex-1 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full select-none"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Gridlines + Right Price Axis (auto-hide labels near level badges) */}
          {gridLevels.map((lvl, idx) => {
            const y = yFor(lvl);
            const badgePositions = [validCW, validZG, validPW, effectiveSpot].map(
              (p) => Math.max(padT + 10, Math.min(padT + innerH - 10, yFor(p)))
            );
            const overlapsBadge = badgePositions.some(
              (by) => Math.abs(by - y) < 16
            );
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#0e131e"
                  strokeWidth={1}
                />
                {!overlapsBadge && (
                  <text
                    x={width - padR + 8}
                    y={y + 3}
                    fill="#64748b"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {formatPrice(lvl)}
                  </text>
                )}
              </g>
            );
          })}

          {[0.2, 0.4, 0.6, 0.8].map((frac) => (
            <line
              key={frac}
              x1={padL + innerW * frac}
              x2={padL + innerW * frac}
              y1={padT}
              y2={padT + innerH}
              stroke="#0b0f18"
              strokeWidth={1}
            />
          ))}

          {/* Volume Bars at Bottom */}
          {visiblePoints.map((p, i) => {
            const volH = ((p.volume ?? 1500) / maxVol) * 32;
            const isUp = (p.close ?? p.spot) >= (p.open ?? p.spot);
            return (
              <rect
                key={`v_${i}`}
                x={xFor(i) - candleWidth / 2}
                y={padT + innerH - volH}
                width={candleWidth}
                height={volH}
                fill={isUp ? "rgba(16,185,129,0.14)" : "rgba(244,63,94,0.14)"}
              />
            );
          })}

          {/* Green Ceiling, Blue Flip, Red Floor Bands & Labels */}
          {structuralLines.map((line) => {
            const y = Math.max(padT + 10, Math.min(padT + innerH - 10, yFor(line.price)));
            return (
              <g key={line.label}>
                <rect
                  x={padL}
                  y={y - 7}
                  width={innerW}
                  height={14}
                  fill={line.band}
                />
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke={line.color}
                  strokeWidth={1.3}
                  strokeDasharray="5 4"
                  opacity={0.95}
                />
                <rect
                  x={padL + 4}
                  y={y - 16}
                  width={line.label.length * 5.8 + 10}
                  height={13}
                  rx={3}
                  fill="rgba(4, 6, 11, 0.85)"
                />
                <text
                  x={padL + 8}
                  y={y - 6}
                  fill={line.color}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {line.label}
                </text>
                <rect
                  x={width - padR + 3}
                  y={y - 9}
                  width={padR - 7}
                  height={18}
                  rx={3}
                  fill={line.bg}
                  stroke={line.color}
                  strokeWidth={0.9}
                />
                <text
                  x={width - padR + 9}
                  y={y + 3.5}
                  fill="#f8fafc"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {formatPrice(line.price)}
                </text>
              </g>
            );
          })}

          {/* Price Candles or Line */}
          {chartStyle === "candles" ? (
            visiblePoints.map((p, i) => {
              const o = p.open ?? p.spot;
              const h = p.high ?? p.spot;
              const l = p.low ?? p.spot;
              const c = p.close ?? p.spot;
              const isUp = c >= o;
              const color = isUp ? "#10b981" : "#f43f5e";
              const x = xFor(i);
              const yTop = yFor(Math.max(o, c));
              const yBot = yFor(Math.min(o, c));
              const bodyH = Math.max(2, yBot - yTop);

              return (
                <g key={`c_${i}`}>
                  <line
                    x1={x}
                    x2={x}
                    y1={yFor(h)}
                    y2={yFor(l)}
                    stroke={color}
                    strokeWidth={1.2}
                  />
                  <rect
                    x={x - candleWidth / 2}
                    y={yTop}
                    width={candleWidth}
                    height={bodyH}
                    rx={1}
                    fill={isUp ? "#059669" : "#e11d48"}
                    stroke={color}
                    strokeWidth={0.6}
                  />
                </g>
              );
            })
          ) : (
            <path
              d={lineD}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
          )}

          {/* Live / Replay Spot Tag */}
          <g>
            <line
              x1={padL}
              x2={width - padR}
              y1={yFor(effectiveSpot)}
              y2={yFor(effectiveSpot)}
              stroke="#f59e0b"
              strokeWidth={1.1}
              strokeDasharray="2 3"
            />
            <rect
              x={width - padR + 3}
              y={yFor(effectiveSpot) - 9}
              width={padR - 7}
              height={18}
              rx={3}
              fill="#f59e0b"
            />
            <text
              x={width - padR + 9}
              y={yFor(effectiveSpot) + 3.5}
              fill="#040508"
              fontSize="10"
              fontWeight="800"
              fontFamily="var(--font-mono)"
            >
              {formatPrice(effectiveSpot)}
            </text>
          </g>

          {/* Bottom Time Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            if (!visiblePoints.length) return null;
            const idx = Math.min(
              visiblePoints.length - 1,
              Math.floor(frac * Math.max(0, visiblePoints.length - 1))
            );
            const pt = visiblePoints[idx];
            if (!pt) return null;
            return (
              <text
                key={frac}
                x={xFor(idx)}
                y={height - 8}
                textAnchor={frac === 0 ? "start" : frac === 1 ? "end" : "middle"}
                fill="#475569"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                {pt.timeLabel}
              </text>
            );
          })}

          {/* Interactive Crosshair */}
          {hoverIdx !== null && visiblePoints[hoverIdx] && (
            <g>
              <line
                x1={xFor(hoverIdx)}
                x2={xFor(hoverIdx)}
                y1={padT}
                y2={padT + innerH}
                stroke="#64748b"
                strokeDasharray="3 3"
              />
              <line
                x1={padL}
                x2={width - padR}
                y1={yFor(visiblePoints[hoverIdx].close ?? visiblePoints[hoverIdx].spot)}
                y2={yFor(visiblePoints[hoverIdx].close ?? visiblePoints[hoverIdx].spot)}
                stroke="#64748b"
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* Hover Areas */}
          {visiblePoints.map((_, i) => (
            <rect
              key={i}
              x={xFor(i) - innerW / slotCount / 2}
              y={padT}
              width={innerW / slotCount}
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
