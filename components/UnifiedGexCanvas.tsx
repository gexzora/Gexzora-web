"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  FuturesConversion,
  IntradayFlowPoint,
  MajorLevels,
  StrikeData,
} from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";
import { useTheme } from "./ThemeProvider";
import AppleDropdown from "./AppleDropdown";
import { HISTORY_UI_ENABLED } from "@/lib/market-status";
import {
  TIME_ZONE_OPTIONS,
  formatClock,
  type ClassicSettings,
} from "@/lib/classic-settings";

interface UnifiedGexCanvasProps {
  ticker: string;
  spot: number;
  majors: MajorLevels;
  strikes: StrikeData[];
  points: IntradayFlowPoint[];
  futures?: FuturesConversion;
  showFuturesOverlay: boolean;
  barSource: "vol" | "oi";
  showPriors: boolean;
  replayIndex: number | null;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToggleBarSource: () => void;
  onTogglePriors: () => void;
  onOpenGuide?: () => void;
  onSelectStrikeAlert?: (price: number) => void;
  settings: ClassicSettings;
  onChangeSettings: (patch: Partial<ClassicSettings>) => void;
  onResetSettings: () => void;
  /** Unix seconds of the latest feed update (live mode) */
  updatedAt?: number;
  /** Set (e.g. "MARKET CLOSED") when the market is not open; null while open */
  marketLabel?: string | null;
  /** YYYY-MM-DD when viewing a recorded session, otherwise null (live) */
  historyDate: string | null;
  availableDates: string[];
  historyLoading: boolean;
  onChangeHistoryDate: (date: string | null) => void;
}

export default function UnifiedGexCanvas({
  ticker,
  spot,
  majors,
  strikes,
  points,
  futures,
  showFuturesOverlay,
  barSource,
  showPriors: showPriorsProp,
  replayIndex,
  sidebarCollapsed,
  onToggleSidebar,
  onToggleBarSource,
  onTogglePriors,
  settings,
  onChangeSettings,
  onResetSettings,
  updatedAt,
  marketLabel,
  historyDate,
  availableDates,
  historyLoading,
  onChangeHistoryDate,
}: UnifiedGexCanvasProps) {
  const fmtAxisTime = (unixSec: number, withSeconds: boolean): string =>
    formatClock(unixSec, settings, { seconds: withSeconds });
  const fmtFull = (unixSec: number): string =>
    formatClock(unixSec, settings, {
      seconds: settings.showSeconds,
      zoneName: true,
    });
  const { theme } = useTheme();
  const isLight = theme === "light";
  const chartFont = "var(--gz-chart-font)";
  const simple = settings.simple;
  const showPriors = showPriorsProp && !simple;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chartStyle, setChartStyle] = useState<"candles" | "line">("candles");
  const [zoomAroundSpot, setZoomAroundSpot] = useState(false);
  const [customYRange, setCustomYRange] = useState<{
    min: number;
    max: number;
  } | null>(null);
  const [customXRange, setCustomXRange] = useState<{
    min: number;
    max: number;
  } | null>(null);
  const [gexScale, setGexScale] = useState(1);

  const [dims, setDims] = useState({ width: 1120, height: 640 });
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [hoverZone, setHoverZone] = useState<
    "plot" | "yAxis" | "xAxis" | "gexAxis" | null
  >(null);
  const [dragMode, setDragMode] = useState<
    "yAxis" | "xAxis" | "gexAxis" | "pan" | null
  >(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<{
    mode: "yAxis" | "xAxis" | "gexAxis" | "pan";
    startClientX: number;
    startClientY: number;
    startMinY: number;
    startMaxY: number;
    startMinX: number;
    startMaxX: number;
    startGexScale: number;
    innerWPx: number;
    innerHPx: number;
  } | null>(null);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("gz-fullscreen", { detail: isFullscreen })
    );
    return () => {
      window.dispatchEvent(new CustomEvent("gz-fullscreen", { detail: false }));
    };
  }, [isFullscreen]);

  // Measure real container pixels so candles, wicks, circles and text render 1:1 without distortion
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const w = Math.max(360, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      setDims((prev) =>
        prev.width === w && prev.height === h ? prev : { width: w, height: h }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen]);

  // Reset custom X/Y/GEX zoom when switching underlying symbol
  useEffect(() => {
    setCustomYRange(null);
    setCustomXRange(null);
    setZoomAroundSpot(false);
    setGexScale(1);
  }, [ticker]);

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

  // Auto-switch to OI when Volume bars are completely flat (e.g. premarket)
  const effectiveBarSource: "vol" | "oi" = useMemo(() => {
    if (barSource === "oi") return "oi";
    const hasVol = strikes.some((s) => Math.abs(s.netGexVol) >= 0.01);
    const hasOi = strikes.some((s) => Math.abs(s.netGexOi) >= 0.01);
    return !hasVol && hasOi ? "oi" : "vol";
  }, [barSource, strikes]);

  // Affine / Additive futures price conversion
  const convPrice = (p: number): number => {
    if (!showFuturesOverlay || !futures) return p;
    return p * futures.multiplier + futures.additive;
  };
  const fmtPrice = (p: number): string => convPrice(p).toFixed(2);

  const activeCallWall =
    effectiveBarSource === "oi"
      ? majors.majorPosOi > 0
        ? majors.majorPosOi
        : majors.callWall
      : majors.callWall > 0
      ? majors.callWall
      : effectiveSpot;
  const activePutWall =
    effectiveBarSource === "oi"
      ? majors.majorNegOi > 0
        ? majors.majorNegOi
        : majors.putWall
      : majors.putWall > 0
      ? majors.putWall
      : effectiveSpot;
  const activeZeroGamma =
    majors.zeroGamma > 0 ? majors.zeroGamma : effectiveSpot;

  const { width, height } = dims;
  const compact = width < 560;
  const padL = compact ? 58 : 74;
  const padR = compact ? 92 : 114;
  const padT = 28;
  const padB = 28;
  const innerW = Math.max(120, width - padL - padR);
  const innerH = Math.max(180, height - padT - padB);
  const xZero = padL + innerW * 0.48;

  // Default Time X-Axis bounds spanning the trading session (stable during playback)
  const autoXRange = useMemo(() => {
    const firstTs = points[0]?.timestamp ?? Math.floor(Date.now() / 1000) - 3600;
    const lastTs = points[points.length - 1]?.timestamp ?? firstTs + 3600;
    const rawSpan = Math.max(300, lastTs - firstTs);
    // Keep session view spacious (~6.5h regular session window) so candles don't cram
    const targetEnd =
      rawSpan < 5 * 3600
        ? Math.max(lastTs + 1800, firstTs + 6.2 * 3600)
        : lastTs + rawSpan * 0.12;
    return {
      min: firstTs - Math.max(180, rawSpan * 0.02),
      max: targetEnd,
    };
  }, [points]);

  const xMinTime = customXRange ? customXRange.min : autoXRange.min;
  const xMaxTime = customXRange ? customXRange.max : autoXRange.max;
  const xSpanSec = Math.max(120, xMaxTime - xMinTime);
  const xForTime = (ts: number) =>
    padL + ((ts - xMinTime) / xSpanSec) * innerW;
  const timeForX = (px: number) =>
    xMinTime + ((px - padL) / innerW) * xSpanSec;

  // Default Tight Auto-Fit Y-Axis bounds
  const autoYRange = useMemo(() => {
    const wallSpan = Math.max(
      Math.abs(activeCallWall - activePutWall),
      Math.abs(activeCallWall - effectiveSpot),
      Math.abs(effectiveSpot - activePutWall)
    );

    if (zoomAroundSpot) {
      const span = Math.max(
        2,
        Math.min(effectiveSpot * 0.009, Math.max(6, wallSpan * 0.65))
      );
      return { min: effectiveSpot - span, max: effectiveSpot + span };
    }

    const windowHalf = Math.max(effectiveSpot * 0.018, wallSpan * 1.35, 8);
    const focusCandidates = strikes.filter(
      (s) => Math.abs(s.strike - effectiveSpot) <= windowHalf
    );
    let maxFocusMag = 0;
    for (const s of focusCandidates) {
      const val = effectiveBarSource === "oi" ? s.netGexOi : s.netGexVol;
      maxFocusMag = Math.max(maxFocusMag, Math.abs(val));
    }

    const relevantStrikes = focusCandidates
      .filter((s) => {
        const val = effectiveBarSource === "oi" ? s.netGexOi : s.netGexVol;
        return Math.abs(val) >= maxFocusMag * 0.22;
      })
      .map((s) => s.strike);

    const allPrices = [
      effectiveSpot,
      activeCallWall,
      activePutWall,
      activeZeroGamma,
      ...visiblePoints.flatMap((p) => [p.high ?? p.spot, p.low ?? p.spot]),
      ...relevantStrikes,
    ].filter((n) => Number.isFinite(n) && n > 0);

    const rawMin = allPrices.length ? Math.min(...allPrices) : effectiveSpot - 20;
    const rawMax = allPrices.length ? Math.max(...allPrices) : effectiveSpot + 20;
    const rawSpan = Math.max(2, rawMax - rawMin);
    return {
      min: rawMin - rawSpan * 0.16,
      max: rawMax + rawSpan * 0.16,
    };
  }, [
    zoomAroundSpot,
    effectiveSpot,
    activeCallWall,
    activePutWall,
    activeZeroGamma,
    strikes,
    effectiveBarSource,
    visiblePoints,
  ]);

  const minPrice = customYRange ? customYRange.min : autoYRange.min;
  const maxPrice = customYRange ? customYRange.max : autoYRange.max;
  const priceSpan = Math.max(0.01, maxPrice - minPrice);
  const yFor = (p: number) =>
    padT + innerH - ((p - minPrice) / priceSpan) * innerH;
  const priceForY = (py: number) =>
    maxPrice - ((py - padT) / innerH) * priceSpan;

  const yTicks = useMemo(() => {
    const count = Math.max(6, Math.min(12, Math.round(innerH / 58)));
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(minPrice + (priceSpan * i) / count);
    }
    return ticks;
  }, [minPrice, priceSpan, innerH]);

  const xTicks = useMemo(() => {
    // Snap to "nice" clock steps so labels read 9:30:00, 9:35:00 … not 9:32:17
    const target = Math.max(4, Math.min(10, Math.round(innerW / 118)));
    const steps = [
      1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800,
    ];
    const step =
      steps.find((st) => xSpanSec / st <= target) ?? steps[steps.length - 1];
    const ticks: number[] = [];
    for (let t = Math.ceil(xMinTime / step) * step; t <= xMaxTime; t += step) {
      ticks.push(t);
    }
    return ticks;
  }, [xMinTime, xMaxTime, xSpanSec, innerW]);

  // Horizontal GEX magnitude scale centered around xZero
  const { maxGexAbs, visibleStrikes, barHeightPx } = useMemo(() => {
    const inView = strikes.filter(
      (s) => s.strike >= minPrice && s.strike <= maxPrice
    );
    let maxVal = 1;
    for (const s of inView) {
      const val = effectiveBarSource === "oi" ? s.netGexOi : s.netGexVol;
      maxVal = Math.max(maxVal, Math.abs(val));
      if (showPriors && effectiveBarSource === "vol" && s.priors?.length) {
        for (const pr of s.priors) {
          maxVal = Math.max(maxVal, Math.abs(pr));
        }
      }
    }
    const scaledMax = Math.max(1, maxVal / gexScale);
    const thick =
      settings.barThickness === "thin"
        ? 0.34
        : settings.barThickness === "thick"
        ? 0.82
        : 0.56;
    const bh = Math.max(
      2,
      Math.min(
        settings.barThickness === "thick" ? 11 : 7,
        (innerH / Math.max(16, inView.length)) * thick
      )
    );
    return { maxGexAbs: scaledMax, visibleStrikes: inView, barHeightPx: bh };
  }, [
    strikes,
    minPrice,
    maxPrice,
    effectiveBarSource,
    showPriors,
    innerH,
    gexScale,
    settings.barThickness,
  ]);

  const halfBarW = Math.min(xZero - padL, width - padR - xZero) * 0.88;
  const xForGex = (val: number) =>
    xZero + (Math.max(-maxGexAbs, Math.min(maxGexAbs, val)) / maxGexAbs) * halfBarW;

  // Dynamic candlestick width matched cleanly to pixel distance between bars
  const candleW = useMemo(() => {
    if (visiblePoints.length < 2) return 6;
    const dt = Math.max(
      30,
      visiblePoints[1].timestamp - visiblePoints[0].timestamp
    );
    const stepPx = (dt / xSpanSec) * innerW;
    return Math.max(2, Math.min(14, stepPx * 0.65));
  }, [visiblePoints, xSpanSec, innerW]);

  const lineD = useMemo(() => {
    if (!visiblePoints.length) return "";
    return visiblePoints
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${xForTime(p.timestamp).toFixed(1)} ${yFor(
            p.close ?? p.spot
          ).toFixed(1)}`
      )
      .join(" ");
  }, [visiblePoints, minPrice, maxPrice, xMinTime, xMaxTime, innerW, innerH]);

  // Closest candle & strike near hover cursor
  const hoverCandleIdx = useMemo(() => {
    if (hoverX === null || !visiblePoints.length) return null;
    if (hoverX < padL || hoverX > width - padR) return null;
    const targetTs = timeForX(hoverX);
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < visiblePoints.length; i++) {
      const diff = Math.abs(visiblePoints[i].timestamp - targetTs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const barPx = xForTime(visiblePoints[bestIdx].timestamp);
    if (Math.abs(barPx - hoverX) > Math.max(18, candleW * 2)) return null;
    return bestIdx;
  }, [hoverX, visiblePoints, xMinTime, xMaxTime, innerW, candleW, width]);

  const hoverYPrice =
    hoverY !== null && hoverY >= padT && hoverY <= padT + innerH
      ? priceForY(hoverY)
      : null;

  const hoveredStrike = useMemo(() => {
    if (hoverYPrice === null || !visibleStrikes.length) return null;
    return visibleStrikes.reduce((best, cur) =>
      Math.abs(cur.strike - hoverYPrice) < Math.abs(best.strike - hoverYPrice)
        ? cur
        : best
    );
  }, [hoverYPrice, visibleStrikes]);

  const activeCandle =
    hoverCandleIdx !== null
      ? visiblePoints[hoverCandleIdx]
      : visiblePoints[visiblePoints.length - 1];

  const liveCandleTs =
    visiblePoints[visiblePoints.length - 1]?.timestamp ?? autoXRange.min;
  const cursorX = xForTime(liveCandleTs);

  const badgePositions = [activeCallWall, activePutWall, effectiveSpot]
    .map((p) => yFor(p))
    .filter((y) => y >= padT - 4 && y <= padT + innerH + 4)
    .map((y) => Math.max(padT + 10, Math.min(padT + innerH - 10, y)));

  const liveRef = useRef({
    minY: minPrice,
    maxY: maxPrice,
    minX: xMinTime,
    maxX: xMaxTime,
    effectiveSpot,
    innerW,
    innerH,
    padL,
    padT,
    width,
    height,
    liveCandleTs,
  });
  liveRef.current = {
    minY: minPrice,
    maxY: maxPrice,
    minX: xMinTime,
    maxX: xMaxTime,
    effectiveSpot,
    innerW,
    innerH,
    padL,
    padT,
    width,
    height,
    liveCandleTs,
  };

  const clampYSpan = (raw: number, spotRef: number) => {
    const minAllowed = Math.max(0.5, (spotRef || 100) * 0.001);
    const maxAllowed = Math.max(30, (spotRef || 100) * 0.35);
    return Math.max(minAllowed, Math.min(maxAllowed, raw));
  };

  const clampXSpan = (raw: number) => Math.max(360, Math.min(14 * 3600, raw));

  const isAdjusted =
    customYRange !== null ||
    customXRange !== null ||
    zoomAroundSpot ||
    Math.abs(gexScale - 1) > 0.01;

  const resetAllAxes = () => {
    setCustomYRange(null);
    setCustomXRange(null);
    setZoomAroundSpot(false);
    setGexScale(1);
  };

  const zoomBothAxes = (factor: number) => {
    const r = liveRef.current;
    // Zoom Y around spot (if visible) or vertical midpoint
    const ySpan = Math.max(0.01, r.maxY - r.minY);
    const nextYSpan = clampYSpan(ySpan * factor, r.effectiveSpot);
    const yAnchor =
      r.effectiveSpot >= r.minY && r.effectiveSpot <= r.maxY
        ? r.effectiveSpot
        : (r.minY + r.maxY) / 2;
    const yFrac = Math.max(0.05, Math.min(0.95, (yAnchor - r.minY) / ySpan));
    const nextYMin = yAnchor - yFrac * nextYSpan;
    setCustomYRange({ min: nextYMin, max: nextYMin + nextYSpan });

    // Zoom X around latest candle timestamp (if in view) or horizontal midpoint
    const xSpan = Math.max(120, r.maxX - r.minX);
    const nextXSpan = clampXSpan(xSpan * factor);
    const xAnchor =
      r.liveCandleTs >= r.minX && r.liveCandleTs <= r.maxX
        ? r.liveCandleTs
        : (r.minX + r.maxX) / 2;
    const xFrac = Math.max(0.08, Math.min(0.92, (xAnchor - r.minX) / xSpan));
    const nextXMin = xAnchor - xFrac * nextXSpan;
    setCustomXRange({ min: nextXMin, max: nextXMin + nextXSpan });
  };

  // Native non-passive wheel zoom (zone-aware: Y-axis = Y only, X-axis = X only, Plot = 2D X+Y)
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("[data-no-zoom]")) return;
      e.preventDefault();
      const svgEl = svgRef.current;
      if (!svgEl) return;
      const rect = svgEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const r = liveRef.current;
      const px = ((e.clientX - rect.left) / rect.width) * r.width;
      const py = ((e.clientY - rect.top) / rect.height) * r.height;

      const normDelta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      const factor = Math.exp(
        Math.max(-240, Math.min(240, normDelta)) * 0.0014
      );

      if (px <= r.padL) {
        // Left Y-axis only
        const ySpan = Math.max(0.01, r.maxY - r.minY);
        const nextYSpan = clampYSpan(ySpan * factor, r.effectiveSpot);
        const yFrac = Math.max(
          0.05,
          Math.min(0.95, 1 - (py - r.padT) / r.innerH)
        );
        const yAnchor = r.minY + yFrac * ySpan;
        const nextYMin = yAnchor - yFrac * nextYSpan;
        setCustomYRange({ min: nextYMin, max: nextYMin + nextYSpan });
        return;
      }

      if (py >= r.padT + r.innerH) {
        // Bottom Time X-axis only
        const xSpan = Math.max(120, r.maxX - r.minX);
        const nextXSpan = clampXSpan(xSpan * factor);
        const xFrac = Math.max(0.05, Math.min(0.95, (px - r.padL) / r.innerW));
        const xAnchor = r.minX + xFrac * xSpan;
        const nextXMin = xAnchor - xFrac * nextXSpan;
        setCustomXRange({ min: nextXMin, max: nextXMin + nextXSpan });
        return;
      }

      if (py <= r.padT) {
        // Top GEX amplitude bar scale only
        setGexScale((s) =>
          Math.max(0.25, Math.min(4, Number((s / factor).toFixed(3))))
        );
        return;
      }

      // Plot area: zoom both X & Y cleanly anchored under cursor!
      const ySpan = Math.max(0.01, r.maxY - r.minY);
      const nextYSpan = clampYSpan(ySpan * factor, r.effectiveSpot);
      const yFrac = Math.max(
        0.05,
        Math.min(0.95, 1 - (py - r.padT) / r.innerH)
      );
      const yAnchor = r.minY + yFrac * ySpan;
      const nextYMin = yAnchor - yFrac * nextYSpan;
      setCustomYRange({ min: nextYMin, max: nextYMin + nextYSpan });

      const xSpan = Math.max(120, r.maxX - r.minX);
      const nextXSpan = clampXSpan(xSpan * factor);
      const xFrac = Math.max(0.05, Math.min(0.95, (px - r.padL) / r.innerW));
      const xAnchor = r.minX + xFrac * xSpan;
      const nextXMin = xAnchor - xFrac * nextXSpan;
      setCustomXRange({ min: nextXMin, max: nextXMin + nextXSpan });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Global pointer drag handlers for Y-axis zoom, X-axis zoom, Top GEX scale, & 2D plot pan
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const dx = e.clientX - st.startClientX;
      const dy = e.clientY - st.startClientY;

      if (st.mode === "yAxis") {
        const factor = Math.exp(dy * 0.0065);
        const span0 = Math.max(0.01, st.startMaxY - st.startMinY);
        const nextSpan = clampYSpan(
          span0 * factor,
          liveRef.current.effectiveSpot
        );
        const mid = (st.startMinY + st.startMaxY) / 2;
        setCustomYRange({ min: mid - nextSpan / 2, max: mid + nextSpan / 2 });
      } else if (st.mode === "xAxis") {
        const factor = Math.exp(-dx * 0.0055);
        const span0 = Math.max(120, st.startMaxX - st.startMinX);
        const nextSpan = clampXSpan(span0 * factor);
        const mid = (st.startMinX + st.startMaxX) / 2;
        setCustomXRange({ min: mid - nextSpan / 2, max: mid + nextSpan / 2 });
      } else if (st.mode === "gexAxis") {
        const factor = Math.exp(dx * 0.006);
        setGexScale(
          Math.max(0.25, Math.min(4, Number((st.startGexScale * factor).toFixed(3))))
        );
      } else {
        // 2D Pan: simultaneous vertical price pan & horizontal time pan
        const ySpan0 = Math.max(0.01, st.startMaxY - st.startMinY);
        const dPrice = (dy / Math.max(40, st.innerHPx)) * ySpan0;
        setCustomYRange({
          min: st.startMinY + dPrice,
          max: st.startMaxY + dPrice,
        });

        const xSpan0 = Math.max(120, st.startMaxX - st.startMinX);
        const dTime = (dx / Math.max(60, st.innerWPx)) * xSpan0;
        setCustomXRange({
          min: st.startMinX - dTime,
          max: st.startMaxX - dTime,
        });
      }
    };

    const onPointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setDragMode(null);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px >= width - padR) return;

    let mode: "yAxis" | "xAxis" | "gexAxis" | "pan" = "pan";
    if (px <= padL) mode = "yAxis";
    else if (py >= padT + innerH) mode = "xAxis";
    else if (py <= padT) mode = "gexAxis";

    dragStateRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startMinY: minPrice,
      startMaxY: maxPrice,
      startMinX: xMinTime,
      startMaxX: xMaxTime,
      startGexScale: gexScale,
      innerWPx: innerW,
      innerHPx: innerH,
    };
    setDragMode(mode);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    setHoverX(px);
    setHoverY(py);
    if (px <= padL) setHoverZone("yAxis");
    else if (px >= width - padR) setHoverZone(null);
    else if (py >= padT + innerH) setHoverZone("xAxis");
    else if (py <= padT) setHoverZone("gexAxis");
    else setHoverZone("plot");
  };

  const handleDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px <= padL) {
      setCustomYRange(null);
      setZoomAroundSpot(false);
    } else if (py >= padT + innerH) {
      setCustomXRange(null);
    } else if (py <= padT) {
      setGexScale(1);
    } else {
      resetAllAxes();
    }
  };

  const handleSaveSnapshot = () => {
    const label = `${
      showFuturesOverlay && futures
        ? futures.contract || futures.futuresSymbol
        : ticker
    } | Spot ${fmtPrice(effectiveSpot)} | Call Wall ${fmtPrice(
      activeCallWall
    )} | Zero Gamma ${fmtPrice(activeZeroGamma)} | Put Wall ${fmtPrice(
      activePutWall
    )}`;
    navigator.clipboard.writeText(label);
  };

  const hoverTimeLabel =
    hoverX !== null && hoverX >= padL && hoverX <= width - padR
      ? fmtAxisTime(timeForX(hoverX), settings.showSeconds)
      : null;

  const hoverPillW = settings.showSeconds ? (settings.clock24 ? 64 : 78) : 58;

  const cursorClass =
    dragMode === "yAxis" || hoverZone === "yAxis"
      ? "cursor-ns-resize"
      : dragMode === "xAxis" ||
        hoverZone === "xAxis" ||
        dragMode === "gexAxis" ||
        hoverZone === "gexAxis"
      ? "cursor-ew-resize"
      : dragMode === "pan"
      ? "cursor-grabbing"
      : "cursor-crosshair";

  return (
    <motion.div
      layout
      transition={{ layout: { duration: 0.38, ease: [0.22, 1, 0.36, 1] } }}
      className={`flex h-full w-full flex-col bg-[#04060b] select-none ${
        settings.font === "mono" ? "gz-font-mono" : "gz-font-sans"
      } ${isFullscreen ? "fixed inset-0 z-50" : "relative"}`}
    >
      {/* Single-line toolbar controls + session date controls (only when non-empty) */}
      {(historyDate || replayIndex !== null || marketLabel || HISTORY_UI_ENABLED) && (
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-white/[0.06] bg-[#060910] px-3 py-1.5 text-[11.5px] tabular-nums">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          {historyDate && (
            <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
              Historical · {historyDate}
            </span>
          )}
          {replayIndex !== null && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              REPLAY {replayIndex + 1}/{points.length}
            </span>
          )}
          {replayIndex !== null && !historyDate && (
            <span className="text-[10px] text-slate-400">
              Price replays. Bars and levels stay at the latest reading.
            </span>
          )}
        </div>

        <div className="flex min-w-0 max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] text-slate-500">
          {marketLabel && (
            <span className="hidden shrink-0 rounded bg-slate-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-300 sm:inline">
              {marketLabel} · showing last session
            </span>
          )}

          {/* Session date picker (recorded history) — hidden until a real history source exists */}
          {HISTORY_UI_ENABLED && (
          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-black/40 px-1.5 py-0.5">
            <CalendarDays className="h-3.5 w-3.5 text-violet-300" />
            <input
              type="date"
              value={historyDate ?? ""}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => onChangeHistoryDate(e.target.value || null)}
              title="Load a recorded session by date"
              className="w-[104px] bg-transparent text-[11px] text-slate-200 [color-scheme:dark] focus:outline-none"
            />
            {!simple && availableDates.slice(0, 2).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onChangeHistoryDate(d)}
                title={`Recorded session ${d}`}
                className={`hidden rounded px-1 py-0.5 text-[10px] lg:inline ${
                  historyDate === d
                    ? "bg-violet-500/30 font-bold text-violet-200"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {d.slice(5)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChangeHistoryDate(null)}
              title="Return to live session"
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                historyDate
                  ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                  : "text-emerald-400"
              }`}
            >
              {historyLoading ? "…" : "LIVE"}
            </button>
          </div>
          )}
        </div>
      </div>
      )}

      <AnimatePresence initial={false}>
        {simple && (
          <motion.div
            key="plain-summary"
            initial={{ height: 0, opacity: 0, y: -6 }}
            animate={{ height: "auto", opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <PlainSummary
              ticker={showFuturesOverlay && futures ? futures.futuresSymbol : ticker}
              spot={fmtPrice(effectiveSpot)}
              zeroGamma={fmtPrice(activeZeroGamma)}
              callWall={fmtPrice(activeCallWall)}
              putWall={fmtPrice(activePutWall)}
              above={effectiveSpot >= activeZeroGamma}
              historical={!!historyDate}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 1:1 Pixel SVG Canvas */}
      <div
        ref={canvasWrapRef}
        className="relative flex-1 overflow-hidden touch-none"
      >
        {!simple && hoveredStrike && strikes.length > 0 && (
          <div
            style={{ left: padL + 8, bottom: padB + 8 }}
            className="pointer-events-none absolute z-20 hidden rounded-md border border-white/10 bg-[#060910]/85 px-2 py-1 text-[11px] tabular-nums text-sky-300 backdrop-blur-sm md:block"
          >
            Strike {fmtPrice(hoveredStrike.strike)} (
            {effectiveBarSource === "oi" ? "OI" : "Vol"}:{" "}
            {formatCompactNumber(
              effectiveBarSource === "oi"
                ? hoveredStrike.netGexOi
                : hoveredStrike.netGexVol
            )}
            )
          </div>
        )}
        {strikes.length > 0 && (
          <div
            style={{ right: padR + 8, bottom: padB + 8 }}
            className="pointer-events-none absolute z-20 rounded-md border border-white/10 bg-[#060910]/85 px-2 py-1 text-[11px] tabular-nums text-slate-400 backdrop-blur-sm"
          >
            {effectiveBarSource === "oi" ? "Open Interest" : "Volume GEX"}
            {showPriors && effectiveBarSource === "vol" ? " + Priors" : ""}
          </div>
        )}
        {/* Subtle GEXZORA Watermark */}
        <div
          className={`pointer-events-none absolute right-[122px] top-8 z-10 items-center gap-2 opacity-20 ${
            settings.watermark ? "flex" : "hidden"
          }`}
        >
          <img
            src="/gexzora-logo.jpg"
            alt=""
            className="h-6 w-6 rounded object-cover grayscale contrast-125"
          />
          <div className="font-display text-xs font-bold tracking-[0.28em] text-slate-300">
            GEXZORA
          </div>
        </div>

        {/* Clean GEXBot-Style Floating Vertical Right Toolbar */}
        <motion.div
          layout
          transition={{ layout: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
          className="absolute right-2.5 top-7 z-20 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#080c15]/90 p-1 font-mono text-[10px] shadow-xl backdrop-blur"
        >
          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarCollapsed ? "Show control panel" : "Hide control panel"}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {sidebarCollapsed ? (
              <ChevronLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title="Toggle fullscreen"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-sky-400" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <AnimatePresence initial={false}>
            {!simple && (
              <motion.button
                key="sc-camera"
                type="button"
                onClick={handleSaveSnapshot}
                title="Copy levels summary"
                initial={{ height: 0, opacity: 0, scale: 0.75 }}
                animate={{ height: 28, opacity: 1, scale: 1 }}
                exit={{ height: 0, opacity: 0, scale: 0.75 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="flex w-7 items-center justify-center overflow-hidden rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
              </motion.button>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={() =>
              setChartStyle((s) => (s === "candles" ? "line" : "candles"))
            }
            title="Switch Candles / Line"
            className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold text-sky-300 hover:bg-white/10`}
          >
            {chartStyle === "candles" ? "C" : "L"}
          </button>
          <button
            type="button"
            onClick={onToggleBarSource}
            title={`Bars: ${
              effectiveBarSource === "oi" ? "Open Interest" : "Volume"
            }`}
            className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold hover:bg-white/10 ${
              effectiveBarSource === "oi" ? "text-amber-300" : "text-emerald-300"
            }`}
          >
            {effectiveBarSource === "oi" ? "OI" : "VOL"}
          </button>
          <AnimatePresence initial={false}>
            {!simple && (
              <motion.button
                key="sc-priors"
                type="button"
                onClick={onTogglePriors}
                title="Toggle Lookback Prior Dots"
                initial={{ height: 0, opacity: 0, scale: 0.75 }}
                animate={{ height: 28, opacity: 1, scale: 1 }}
                exit={{ height: 0, opacity: 0, scale: 0.75 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`flex w-7 items-center justify-center overflow-hidden rounded-lg hover:bg-white/10 ${
                  showPriors ? "text-sky-400" : "text-slate-600"
                }`}
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
              </motion.button>
            )}
          </AnimatePresence>
          <div className="my-0.5 h-px bg-white/10" />
          <button
            type="button"
            onClick={() => zoomBothAxes(0.78)}
            title="Zoom in (X & Y)"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomBothAxes(1.28)}
            title="Zoom out (X & Y)"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <AnimatePresence initial={false}>
            {!simple && (
              <motion.button
                key="sc-crosshair"
                type="button"
                onClick={() => {
                  setCustomYRange(null);
                  setZoomAroundSpot((v) => !v);
                }}
                title="Focus tight around Spot"
                initial={{ height: 0, opacity: 0, scale: 0.75 }}
                animate={{ height: 28, opacity: 1, scale: 1 }}
                exit={{ height: 0, opacity: 0, scale: 0.75 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`flex w-7 items-center justify-center overflow-hidden rounded-lg hover:bg-white/10 ${
                  zoomAroundSpot && !customYRange
                    ? "text-cyan-300"
                    : "text-slate-400"
                }`}
              >
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
              </motion.button>
            )}
          </AnimatePresence>
          <div className="my-0.5 h-px bg-white/10" />
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => onChangeSettings({ simple: !simple })}
            aria-pressed={simple}
            title={
              simple
                ? "Beginner friendly view (ON) — click for Advanced"
                : "Beginner friendly view (OFF) — click to enable"
            }
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-200 hover:bg-white/10 ${
              simple
                ? "bg-sky-500/20 text-sky-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <g transform="rotate(45 12 12)">
                <path d="M10.5 2.5a1.5 1.5 0 0 1 3 0c0 1 1 1.5 1 2.5h-5c0-1 1-1.5 1-2.5Z" />
                <rect x="7.5" y="5" width="9" height="2.6" rx="1.2" />
                <path d="M8.5 7.6h7c.9 1.6 1.2 3.4 1.2 5.4v5.5a2.5 2.5 0 0 1-2.5 2.5h-4.4a2.5 2.5 0 0 1-2.5-2.5V13c0-2 .3-3.8 1.2-5.4Z" />
                <path d="M10.5 11.5h3" />
                <path d="M10.5 14.5h3" />
                <path d="M10.5 17.5h3" />
              </g>
            </svg>
          </motion.button>
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            title="Chart settings"
            className={`flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/10 ${
              settingsOpen ? "bg-white/10 text-sky-300" : "text-slate-300"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </motion.div>

        <AnimatePresence>
          {settingsOpen && (
            <SettingsPopover
              key="chart-settings-popover"
              settings={settings}
              onChange={onChangeSettings}
              onReset={onResetSettings}
              onClose={() => setSettingsOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Empty state for dates without recorded data */}
        {historyDate && !historyLoading && points.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="rounded-xl border border-white/10 bg-[#080c15]/90 px-5 py-4 text-center text-sm text-slate-300 shadow-xl">
              <div className="font-semibold text-white">
                No recorded session for {historyDate}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Snapshots are saved automatically while the terminal is open.
                {availableDates.length > 0 && (
                  <> Recorded dates: {availableDates.slice(0, 5).join(", ")}</>
                )}
              </div>
            </div>
          </div>
        )}

        {settings.tooltip &&
          hoverZone === "plot" &&
          hoverX !== null &&
          hoverY !== null &&
          !dragMode && (
            <ChartTooltip
              x={hoverX}
              y={hoverY}
              boxW={width}
              boxH={height}
              timeText={fmtFull(timeForX(hoverX))}
              price={hoverYPrice !== null ? fmtPrice(hoverYPrice) : null}
              spotDelta={
                hoverYPrice !== null
                  ? convPrice(hoverYPrice) - convPrice(effectiveSpot)
                  : null
              }
              candle={
                hoverCandleIdx !== null
                  ? {
                      time: fmtFull(visiblePoints[hoverCandleIdx].timestamp),
                      o: convPrice(
                        visiblePoints[hoverCandleIdx].open ??
                          visiblePoints[hoverCandleIdx].spot
                      ),
                      h: convPrice(
                        visiblePoints[hoverCandleIdx].high ??
                          visiblePoints[hoverCandleIdx].spot
                      ),
                      l: convPrice(
                        visiblePoints[hoverCandleIdx].low ??
                          visiblePoints[hoverCandleIdx].spot
                      ),
                      c: convPrice(
                        visiblePoints[hoverCandleIdx].close ??
                          visiblePoints[hoverCandleIdx].spot
                      ),
                    }
                  : null
              }
              strike={
                hoveredStrike &&
                hoverY !== null &&
                Math.abs(yFor(hoveredStrike.strike) - hoverY) <=
                  Math.max(9, barHeightPx)
                  ? {
                      price: fmtPrice(hoveredStrike.strike),
                      net:
                        effectiveBarSource === "oi"
                          ? hoveredStrike.netGexOi
                          : hoveredStrike.netGexVol,
                      call:
                        effectiveBarSource === "oi"
                          ? hoveredStrike.callGexOi
                          : hoveredStrike.callGexVol,
                      put:
                        effectiveBarSource === "oi"
                          ? hoveredStrike.putGexOi
                          : hoveredStrike.putGexVol,
                      label: effectiveBarSource === "oi" ? "OI" : "Vol",
                      pctOfMax:
                        maxGexAbs > 0
                          ? Math.abs(
                              effectiveBarSource === "oi"
                                ? hoveredStrike.netGexOi
                                : hoveredStrike.netGexVol
                            ) / maxGexAbs
                          : 0,
                    }
                  : null
              }
              levels={[
                { name: "Call Wall", price: activeCallWall, color: "#22c55e" },
                { name: "Zero Gamma", price: activeZeroGamma, color: "#eab308" },
                { name: "Put Wall", price: activePutWall, color: "#f43f5e" },
              ]
                .filter(
                  (l) =>
                    hoverY !== null && Math.abs(yFor(l.price) - hoverY) <= 7
                )
                .map((l) => ({ ...l, price: fmtPrice(l.price) }))}
            />
          )}

        {/* Clean GEXBot-Style Bottom-Right Auto-Fit Reset Button */}
        <button
          type="button"
          onClick={resetAllAxes}
          title="Reset X & Y axes to Auto-Fit (or double-click chart)"
          className={`absolute bottom-1.5 right-3 z-20 flex h-7 items-center gap-1 rounded-full border px-2 font-mono text-[10px] transition ${
            isAdjusted
              ? "border-sky-400/50 bg-sky-500/15 font-bold text-sky-300 shadow"
              : "border-white/10 bg-[#080c15]/80 text-slate-400 hover:text-white"
          }`}
        >
          <RotateCcw className="h-3 w-3" />
          {isAdjusted && <span>Auto</span>}
        </button>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className={`h-full w-full ${cursorClass}`}
          onPointerDown={handlePointerDown}
          onDoubleClick={handleDoubleClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            setHoverX(null);
            setHoverY(null);
            setHoverZone(null);
          }}
        >
          <defs>
            <clipPath id="gexzora-plot-clip">
              <rect x={padL} y={padT} width={innerW} height={innerH} />
            </clipPath>
          </defs>

          {/* Interactive Axis Hover Highlights */}
          <rect
            x={0}
            y={padT}
            width={padL}
            height={innerH}
            fill={
              dragMode === "yAxis" || hoverZone === "yAxis"
                ? "rgba(56, 189, 248, 0.06)"
                : "transparent"
            }
          />
          <rect
            x={padL}
            y={padT + innerH}
            width={innerW}
            height={padB}
            fill={
              dragMode === "xAxis" || hoverZone === "xAxis"
                ? "rgba(34, 211, 238, 0.06)"
                : "transparent"
            }
          />
          <line
            x1={padL}
            x2={padL}
            y1={padT}
            y2={padT + innerH}
            stroke={
              dragMode === "yAxis" || hoverZone === "yAxis"
                ? "#0284c7"
                : "#111827"
            }
            strokeWidth={1}
          />
          <line
            x1={padL}
            x2={width - padR}
            y1={padT + innerH}
            y2={padT + innerH}
            stroke={
              dragMode === "xAxis" || hoverZone === "xAxis"
                ? "#06b6d4"
                : "#111827"
            }
            strokeWidth={1}
          />

          {/* Top GEX Histogram Amplitude Header (-maxGex | 0.00 | +maxGex) */}
          {strikes.length > 0 && (
            <>
          <text
            x={xZero - halfBarW}
            y={18}
            textAnchor="start"
            fill="#94a3b8"
            fontSize="10"
            fontWeight="700"
            fontFamily={chartFont}
          >
            -{formatCompactNumber(maxGexAbs)}
          </text>
          <text
            x={xZero}
            y={18}
            textAnchor="middle"
            fill="#e2e8f0"
            fontSize="10"
            fontWeight="700"
            fontFamily={chartFont}
          >
            0.00
          </text>
          <text
            x={xZero + halfBarW}
            y={18}
            textAnchor="end"
            fill="#94a3b8"
            fontSize="10"
            fontWeight="700"
            fontFamily={chartFont}
          >
            +{formatCompactNumber(maxGexAbs)}
          </text>
            </>
          )}

          {/* Left Price Y-Axis Labels */}
          {yTicks.map((lvl, idx) => {
            const y = yFor(lvl);
            const nearBadge = badgePositions.some(
              (by) =>
                by >= padT &&
                by <= padT + innerH &&
                Math.abs(by - y) < 16
            );
            if (nearBadge) return null;
            return (
              <text
                key={`yl_${idx}`}
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily={chartFont}
              >
                {fmtPrice(lvl)}
              </text>
            );
          })}

          {/* Clipped Main Plot Area */}
          <g clipPath="url(#gexzora-plot-clip)">
            {/* Subtle Vertical Session Time Gridlines */}
            {settings.grid && xTicks.map((ts, idx) => (
              <line
                key={`xg_${idx}`}
                x1={Math.round(xForTime(ts)) + 0.5}
                x2={Math.round(xForTime(ts)) + 0.5}
                y1={padT}
                y2={padT + innerH}
                stroke={isLight ? "#f1f5f9" : "#0c111b"}
                strokeWidth={1}
              />
            ))}

            {/* Horizontal Price Gridlines */}
            {settings.grid && yTicks.map((lvl, idx) => (
              <line
                key={`yg_${idx}`}
                x1={padL}
                x2={width - padR}
                y1={Math.round(yFor(lvl)) + 0.5}
                y2={Math.round(yFor(lvl)) + 0.5}
                stroke={isLight ? "#e2e8f0" : "#0f1420"}
                strokeWidth={1}
              />
            ))}

            {/* Vertical 0.00 Histogram Baseline */}
            <line
              x1={Math.round(xZero) + 0.5}
              x2={Math.round(xZero) + 0.5}
              y1={padT}
              y2={padT + innerH}
              stroke={isLight ? "#cbd5e1" : "#1e293b"}
              strokeWidth={1}
            />

            {/* Gamma Bars Centered on xZero + Blue Lookback Priors */}
            {visibleStrikes.map((s) => {
              const val =
                effectiveBarSource === "oi" ? s.netGexOi : s.netGexVol;
              const yCenter = yFor(s.strike);
              const xEnd = xForGex(val);
              const rectX = Math.min(xZero, xEnd);
              const rectW = Math.max(1.5, Math.abs(xEnd - xZero));
              const isPos = val >= 0;
              const isMajor =
                s.strike === activeCallWall || s.strike === activePutWall;

              return (
                <g key={s.strike}>
                  {Math.abs(val) > 0 && (
                    <rect
                      x={rectX}
                      y={yCenter - barHeightPx / 2}
                      width={rectW}
                      height={barHeightPx}
                      rx={1}
                      fill={isPos ? "#10b981" : "#f43f5e"}
                      opacity={isMajor ? Math.min(1, settings.barOpacity + 0.18) : settings.barOpacity}
                    />
                  )}

                  {showPriors &&
                    effectiveBarSource === "vol" &&
                    s.priors &&
                    s.priors.map((pr, pIdx) => {
                      if (Math.abs(pr) < 0.01) return null;
                      const dotX = xForGex(pr);
                      return (
                        <circle
                          key={pIdx}
                          cx={dotX}
                          cy={yCenter}
                          r={1.8}
                          fill="#38bdf8"
                          opacity={0.92 - pIdx * 0.14}
                        />
                      );
                    })}
                </g>
              );
            })}

            {/* Crisp Dashed Structural Lines */}
            {settings.showLevelLines && (
              <>
            <line
              x1={padL}
              x2={width - padR}
              y1={Math.round(yFor(activeCallWall)) + 0.5}
              y2={Math.round(yFor(activeCallWall)) + 0.5}
              stroke="#22c55e"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.9}
            />
            <line
              x1={padL}
              x2={width - padR}
              y1={Math.round(yFor(activeZeroGamma)) + 0.5}
              y2={Math.round(yFor(activeZeroGamma)) + 0.5}
              stroke="#eab308"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.9}
            />
            <line
              x1={padL}
              x2={width - padR}
              y1={Math.round(yFor(activePutWall)) + 0.5}
              y2={Math.round(yFor(activePutWall)) + 0.5}
              stroke="#f43f5e"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.9}
            />
              </>
            )}

            {/* Intraday OHLC Candlesticks / Price Line (Painted Above Bars for Sharpness) */}
            {chartStyle === "candles" ? (
              visiblePoints.map((p, i) => {
                const o = p.open ?? p.spot;
                const h = p.high ?? p.spot;
                const l = p.low ?? p.spot;
                const c = p.close ?? p.spot;
                const isUp = c >= o;
                const x = xForTime(p.timestamp);
                if (x < padL - candleW || x > width - padR + candleW) return null;

                const yH = yFor(h);
                const yL = yFor(l);
                const yTop = yFor(Math.max(o, c));
                const yBot = yFor(Math.min(o, c));
                const bodyH = Math.max(1.5, yBot - yTop);
                const px = Math.round(x) + 0.5;
                const tv = settings.candleColors === "tv";
                const wickColor = tv
                  ? isUp
                    ? "#26a69a"
                    : "#ef5350"
                  : isLight
                  ? isUp
                    ? "#0f172a"
                    : "#475569"
                  : isUp
                  ? "#f8fafc"
                  : "#94a3b8";

                return (
                  <g key={`c_${i}`}>
                    {/* High/Low Wick */}
                    <line
                      x1={px}
                      x2={px}
                      y1={yH}
                      y2={yL}
                      stroke={wickColor}
                      strokeWidth={1}
                    />
                    {/* Crisp Body with Dark Halo So Candles Pop Over Red Bars */}
                    <rect
                      x={x - candleW / 2}
                      y={yTop}
                      width={candleW}
                      height={bodyH}
                      fill={
                        tv
                          ? isUp
                            ? "#26a69a"
                            : "#ef5350"
                          : isLight
                          ? isUp
                            ? "#ffffff"
                            : "#334155"
                          : isUp
                          ? "#f1f5f9"
                          : "#475569"
                      }
                      stroke={wickColor}
                      strokeWidth={0.75}
                    />
                  </g>
                );
              })
            ) : (
              <path
                d={lineD}
                fill="none"
                stroke={isLight ? "#0f172a" : "#f1f5f9"}
                strokeWidth={1.75}
                strokeLinejoin="round"
              />
            )}

            {/* Live / Replay Spot Horizontal + Vertical Cyan Crosshair */}
            <line
              x1={padL}
              x2={width - padR}
              y1={Math.round(yFor(effectiveSpot)) + 0.5}
              y2={Math.round(yFor(effectiveSpot)) + 0.5}
              stroke="#06b6d4"
              strokeWidth={1}
              opacity={0.9}
            />
            {cursorX >= padL && cursorX <= width - padR && (
              <line
                x1={Math.round(cursorX) + 0.5}
                x2={Math.round(cursorX) + 0.5}
                y1={padT}
                y2={padT + innerH}
                stroke="#06b6d4"
                strokeWidth={1}
                opacity={0.85}
              />
            )}

            {/* Hover Guide Crosshair */}
            {hoverY !== null &&
              hoverX !== null &&
              hoverZone === "plot" && (
                <g pointerEvents="none">
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={Math.round(hoverY) + 0.5}
                    y2={Math.round(hoverY) + 0.5}
                    stroke="#475569"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={Math.round(hoverX) + 0.5}
                    x2={Math.round(hoverX) + 0.5}
                    y1={padT}
                    y2={padT + innerH}
                    stroke="#475569"
                    strokeDasharray="3 3"
                  />
                </g>
              )}
          </g>

          {/* Left & Right Axis Structural Level Pill Badges */}
          {[
            {
              key: "cw",
              price: activeCallWall,
              side: "left" as const,
              bg: "#22c55e",
              fg: "#03140b",
            },
            {
              key: "zg",
              price: activeZeroGamma,
              side: "right" as const,
              bg: "#eab308",
              fg: "#171002",
            },
            {
              key: "pw",
              price: activePutWall,
              side: "left" as const,
              bg: "#e11d48",
              fg: "#ffffff",
            },
            {
              key: "spot",
              price: effectiveSpot,
              side: "left" as const,
              bg: "#06b6d4",
              fg: "#031317",
            },
          ].map((pill) => {
            const rawY = yFor(pill.price);
            if (rawY < padT - 4 || rawY > padT + innerH + 4) return null;
            const yPill = Math.max(
              padT + 10,
              Math.min(padT + innerH - 10, rawY)
            );
            const isLeft = pill.side === "left";
            const rectX = isLeft ? 4 : width - padR + 4;
            const rectW = isLeft ? padL - 8 : 66;
            return (
              <g key={pill.key}>
                <rect
                  x={rectX}
                  y={yPill - 10}
                  width={rectW}
                  height={20}
                  rx={4}
                  fill={pill.bg}
                />
                <text
                  x={rectX + rectW / 2}
                  y={yPill + 3.5}
                  textAnchor="middle"
                  fill={pill.fg}
                  fontSize="10"
                  fontWeight="800"
                  fontFamily={chartFont}
                >
                  {fmtPrice(pill.price)}
                </text>
              </g>
            );
          })}

          {/* Hover Price Pill on Left Y-Axis */}
          {hoverYPrice !== null && (
            <g pointerEvents="none">
              {(() => {
                const yHover = Math.max(
                  padT + 9,
                  Math.min(padT + innerH - 9, hoverY!)
                );
                return (
                  <>
                    <rect
                      x={4}
                      y={yHover - 9}
                      width={padL - 8}
                      height={18}
                      rx={3}
                      fill="#1e293b"
                      stroke="#475569"
                      strokeWidth={0.8}
                    />
                    <text
                      x={padL / 2}
                      y={yHover + 3}
                      textAnchor="middle"
                      fill="#f1f5f9"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily={chartFont}
                    >
                      {fmtPrice(hoverYPrice)}
                    </text>
                  </>
                );
              })()}
            </g>
          )}

          {/* Bottom Time X-Axis Labels Spanning Full Width (True TradingView/GEXBot X-Axis) */}
          {xTicks.map((ts, idx) => {
            const x = xForTime(ts);
            if (x < padL + 12 || x > width - padR - 12) return null;
            return (
              <text
                key={`xt_${idx}`}
                x={x}
                y={height - 9}
                textAnchor="middle"
                fill={isLight ? "#0284c7" : "#22d3ee"}
                fontSize="10"
                fontFamily={chartFont}
              >
                {fmtAxisTime(ts, settings.showSeconds)}
              </text>
            );
          })}

          {/* Hover Time Pill on Bottom X-Axis */}
          {hoverTimeLabel && hoverX !== null && (
            <g pointerEvents="none">
              <rect
                x={Math.max(
                  padL + 2,
                  Math.min(width - padR - hoverPillW - 2, hoverX - hoverPillW / 2)
                )}
                y={padT + innerH + 4}
                width={hoverPillW}
                height={18}
                rx={3}
                fill="#1e293b"
                stroke="#475569"
                strokeWidth={0.8}
              />
              <text
                x={Math.max(
                  padL + hoverPillW / 2 + 2,
                  Math.min(width - padR - hoverPillW / 2 - 2, hoverX)
                )}
                y={padT + innerH + 16}
                textAnchor="middle"
                fill="#f1f5f9"
                fontSize="9.5"
                fontWeight="700"
                fontFamily={chartFont}
              >
                {hoverTimeLabel}
              </text>
            </g>
          )}
        </svg>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Hover tooltip                                                       */
/* ------------------------------------------------------------------ */

function fmtSigned(n: number): string {
  return `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(2)}`;
}

function ChartTooltip({
  x,
  y,
  boxW,
  boxH,
  timeText,
  price,
  spotDelta,
  candle,
  strike,
  levels,
}: {
  x: number;
  y: number;
  boxW: number;
  boxH: number;
  timeText: string;
  price: string | null;
  spotDelta: number | null;
  candle: { time: string; o: number; h: number; l: number; c: number } | null;
  strike: {
    price: string;
    net: number;
    call: number;
    put: number;
    label: string;
    pctOfMax: number;
  } | null;
  levels: { name: string; price: string; color: string }[];
}) {
  const W = 224;
  const estH = 64 + (candle ? 74 : 0) + (strike ? 82 : 0) + levels.length * 18;
  const left = x + 18 + W > boxW - 8 ? x - W - 14 : x + 18;
  const top = Math.max(6, Math.min(boxH - estH - 6, y - 20));
  const chg = candle ? candle.c - candle.o : 0;

  return (
    <div
      className="pointer-events-none absolute z-30 rounded-lg border border-white/15 bg-[#0a0f1a]/95 p-2.5 text-[11.5px] leading-[1.35] text-slate-300 shadow-2xl backdrop-blur"
      style={{ left, top, width: W }}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
        <span className="font-semibold tabular-nums text-white">{timeText}</span>
        {price && (
          <span className="tabular-nums text-sky-300">
            {price}
            {spotDelta !== null && (
              <span
                className={`ml-1.5 text-[10px] ${
                  spotDelta >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {fmtSigned(spotDelta)}
              </span>
            )}
          </span>
        )}
      </div>

      {candle && (
        <div className="mt-1.5 space-y-0.5 tabular-nums">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Candle
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <span>
              <span className="text-slate-500">O</span> {candle.o.toFixed(2)}
            </span>
            <span>
              <span className="text-slate-500">H</span>{" "}
              <span className="text-emerald-300">{candle.h.toFixed(2)}</span>
            </span>
            <span>
              <span className="text-slate-500">L</span>{" "}
              <span className="text-rose-300">{candle.l.toFixed(2)}</span>
            </span>
            <span>
              <span className="text-slate-500">C</span>{" "}
              <span className="text-cyan-300">{candle.c.toFixed(2)}</span>
            </span>
          </div>
          <div className="flex justify-between text-[10.5px] text-slate-400">
            <span>
              Change{" "}
              <span className={chg >= 0 ? "text-emerald-400" : "text-rose-400"}>
                {fmtSigned(chg)}
              </span>
            </span>
            <span>Range {(candle.h - candle.l).toFixed(2)}</span>
          </div>
        </div>
      )}

      {strike && (
        <div className="mt-1.5 space-y-0.5 border-t border-white/10 pt-1.5 tabular-nums">
          <div className="flex justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Strike {strike.price}
            </span>
            <span className="text-[10px] text-slate-500">{strike.label} GEX</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Net</span>
            <span
              className={`font-semibold ${
                strike.net >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {formatCompactNumber(strike.net)}
            </span>
          </div>
          <div className="flex justify-between text-[10.5px]">
            <span className="text-emerald-400/80">
              Call {formatCompactNumber(strike.call)}
            </span>
            <span className="text-rose-400/80">
              Put {formatCompactNumber(strike.put)}
            </span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full ${
                strike.net >= 0 ? "bg-emerald-500" : "bg-rose-500"
              }`}
              style={{ width: `${Math.round(strike.pctOfMax * 100)}%` }}
            />
          </div>
        </div>
      )}

      {levels.map((l) => (
        <div
          key={l.name}
          className="mt-1 flex items-center justify-between rounded px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums"
          style={{ background: `${l.color}22`, color: l.color }}
        >
          <span>{l.name}</span>
          <span>{l.price}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Settings popover                                                    */
/* ------------------------------------------------------------------ */

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex w-full items-center justify-between py-1 text-left text-[12px] text-slate-300 hover:text-white"
    >
      <span>{label}</span>
      <span
        className={`relative h-4 w-7 rounded-full transition ${
          value ? "bg-sky-500" : "bg-white/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
            value ? "left-3.5" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-md border border-white/10 bg-black/40 p-0.5 text-[11px]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`flex-1 rounded px-2 py-1 transition ${
            value === o.id
              ? "bg-sky-500/25 font-semibold text-sky-200"
              : "text-slate-400 hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SettingsPopover({
  settings,
  onChange,
  onReset,
  onClose,
}: {
  settings: ClassicSettings;
  onChange: (patch: Partial<ClassicSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const heading =
    "mb-1 mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 first:mt-0";
  return (
    <motion.div
      data-no-zoom
      initial={{ opacity: 0, scale: 0.94, x: 8, y: -4 }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, x: 6, y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "top right" }}
      className="absolute right-12 top-7 z-40 max-h-[calc(100%-44px)] w-[272px] overflow-y-auto rounded-2xl border border-white/[0.14] bg-[#0e1420]/90 p-3 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-white">
          Chart settings
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className={heading}>Time</div>
      <label className="mb-1 block text-[11px] text-slate-400">
        Display time zone
      </label>
      <AppleDropdown
        value={settings.timeZone}
        onChange={(v) => onChange({ timeZone: v })}
        ariaLabel="Display time zone"
        menuMinWidth={246}
        className="mb-1 w-full py-1.5 text-[12px]"
        options={TIME_ZONE_OPTIONS.map((z) => ({
          value: z.id,
          label: z.label,
        }))}
      />
      <Toggle
        label="Show seconds"
        value={settings.showSeconds}
        onChange={(v) => onChange({ showSeconds: v })}
      />
      <Toggle
        label="24-hour clock"
        value={settings.clock24}
        onChange={(v) => onChange({ clock24: v })}
      />

      <div className={heading}>Typography</div>
      <Segmented
        value={settings.font}
        onChange={(v) => onChange({ font: v })}
        options={[
          { id: "sans", label: "Inter (Pro)" },
          { id: "mono", label: "Monospace" },
        ]}
      />

      <div className={heading}>Candles</div>
      <Segmented
        value={settings.candleColors}
        onChange={(v) => onChange({ candleColors: v })}
        options={[
          { id: "tv", label: "Green / Red" },
          { id: "mono", label: "Mono" },
        ]}
      />

      <div className={heading}>Gamma bars</div>
      <Segmented
        value={settings.barThickness}
        onChange={(v) => onChange({ barThickness: v })}
        options={[
          { id: "thin", label: "Thin" },
          { id: "normal", label: "Normal" },
          { id: "thick", label: "Thick" },
        ]}
      />
      <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
        <span className="w-14">Opacity</span>
        <input
          type="range"
          min={0.3}
          max={1}
          step={0.05}
          value={settings.barOpacity}
          onChange={(e) => onChange({ barOpacity: Number(e.target.value) })}
          className="h-1 flex-1 accent-sky-400"
        />
        <span className="w-8 text-right tabular-nums text-slate-300">
          {Math.round(settings.barOpacity * 100)}%
        </span>
      </div>

      <div className={heading}>Overlays</div>
      <Toggle
        label="Hover tooltip"
        value={settings.tooltip}
        onChange={(v) => onChange({ tooltip: v })}
      />
      <Toggle
        label="Grid lines"
        value={settings.grid}
        onChange={(v) => onChange({ grid: v })}
      />
      <Toggle
        label="Wall / zero-gamma lines"
        value={settings.showLevelLines}
        onChange={(v) => onChange({ showLevelLines: v })}
      />
      <Toggle
        label="Watermark"
        value={settings.watermark}
        onChange={(v) => onChange({ watermark: v })}
      />

      <button
        type="button"
        onClick={onReset}
        className="mt-3 w-full rounded-md border border-white/10 bg-white/[0.04] py-1.5 text-[12px] text-slate-300 hover:bg-white/10 hover:text-white"
      >
        Reset to defaults
      </button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Plain-language summary (Simple view)                                */
/* ------------------------------------------------------------------ */

function PlainSummary({
  ticker,
  spot,
  zeroGamma,
  callWall,
  putWall,
  above,
  historical,
}: {
  ticker: string;
  spot: string;
  zeroGamma: string;
  callWall: string;
  putWall: string;
  above: boolean;
  historical: boolean;
}) {
  const chip = (color: string, label: string, value: string, hint: string) => (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/30 px-2 py-1"
      title={hint}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span className="text-slate-400">{label}</span>
      <strong className="tabular-nums text-white">{value}</strong>
    </span>
  );
  return (
    <div className="border-b border-white/[0.06] bg-[#080c14] px-3 py-2 text-[12.5px] leading-relaxed text-slate-300">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
            above
              ? "bg-emerald-500/15 text-emerald-300"
              : "bg-rose-500/15 text-rose-300"
          }`}
        >
          {above ? "Calm market" : "Fast market"}
        </span>
        <span className="min-w-[300px] flex-1">
          {historical ? "On this day, " : ""}
          {ticker} is at <strong className="text-white">{spot}</strong>,{" "}
          {above ? "above" : "below"} the flip line.{" "}
          {above
            ? "Big traders cushion moves, so price tends to stay in a range between the floor and ceiling."
            : "Big traders amplify moves, so price can run faster and trend — don't expect easy bounces."}
        </span>
        <div className="flex flex-wrap gap-1.5 text-[11.5px]">
          {chip("#22c55e", "Ceiling", callWall, "Call wall — price often stalls here")}
          {chip("#eab308", "Flip line", zeroGamma, "Zero gamma — where the market flips between calm and fast")}
          {chip("#f43f5e", "Floor", putWall, "Put wall — price often finds support here")}
          {chip("#06b6d4", "Price", spot, "Current price")}
        </div>
      </div>
    </div>
  );
}
