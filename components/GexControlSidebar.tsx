"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  HelpCircle,
  Pause,
  Play,
  Radio,
  Settings,
  SkipBack,
  SlidersHorizontal,
} from "lucide-react";
import type {
  GexCategory,
  GexTerminalPayload,
  TickerConfig,
} from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";
import type { PlaybackSpeed } from "./PlaybackBar";
import { useMarketStatus } from "@/lib/market-status";
import { formatClock, type ClassicSettings } from "@/lib/classic-settings";
import AppleDropdown from "./AppleDropdown";

export type SidebarTabMode = "walls" | "pulse" | "velocity" | "radar";

interface GexControlSidebarProps {
  ticker: string;
  tickers: TickerConfig[];
  activeTab: SidebarTabMode;
  category: GexCategory;
  payload: GexTerminalPayload | null;
  showFuturesOverlay: boolean;
  barSource: "vol" | "oi";
  replayIndex: number | null;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  onChangeTab: (tab: SidebarTabMode) => void;
  onChangeTicker: (sym: string) => void;
  onToggleFutures: () => void;
  onChangeCategory: (cat: GexCategory) => void;
  onToggleBarSource: () => void;
  onOpenGuide: () => void;
  onOpenTools: () => void;
  replayOpen: boolean;
  onOpenReplay: () => void;
  onJumpLive: () => void;
  widthPx?: number;
  settings: ClassicSettings;
  historyDate: string | null;
}

export default function GexControlSidebar({
  ticker,
  tickers,
  activeTab,
  category,
  payload,
  showFuturesOverlay,
  barSource,
  replayIndex,
  isPlaying,
  speed,
  onChangeTab,
  onChangeTicker,
  onToggleFutures,
  onChangeCategory,
  onToggleBarSource,
  onOpenGuide,
  onOpenTools,
  replayOpen,
  onOpenReplay,
  onJumpLive,
  widthPx = 276,
  settings,
  historyDate,
}: GexControlSidebarProps) {
  const [volOpen, setVolOpen] = useState(true);
  const [oiOpen, setOiOpen] = useState(false);
  const [maxChangeOpen, setMaxChangeOpen] = useState(true);
  const market = useMarketStatus();
  const marketOpen = market?.phase === "open";
  // null until mounted so SSR and first client render match (no hydration mismatch)
  const [nowSecState, setNowSec] = useState<number | null>(null);
  const nowSec = nowSecState ?? 0;
  useEffect(() => {
    setNowSec(Math.floor(Date.now() / 1000));
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const flowPoints = payload?.intradayFlow || [];
  const totalFrames = flowPoints.length;
  const isReplaying = replayIndex !== null;
  const activeFrameIdx =
    isReplaying && totalFrames > 0
      ? Math.max(0, Math.min(totalFrames - 1, replayIndex))
      : Math.max(0, totalFrames - 1);
  const activePoint =
    totalFrames > 0 ? flowPoints[activeFrameIdx] : undefined;

  const liveSpot = activePoint
    ? activePoint.close ?? activePoint.spot
    : payload?.spot ?? 0;

  const hasFutures = Boolean(payload?.futures);
  const conv = (p: number) => {
    if (!showFuturesOverlay || !payload?.futures) return p;
    return p * payload.futures.multiplier + payload.futures.additive;
  };
  const fmt = (p: number) => conv(p).toFixed(2);

  const volZG = payload?.majors.zeroGamma ?? liveSpot;
  const volCW = payload?.majors.callWall ?? liveSpot;
  const volPW = payload?.majors.putWall ?? liveSpot;
  const netVol =
    isReplaying && payload
      ? payload.sumGexVol
      : activePoint
        ? activePoint.netGexVol
        : payload?.sumGexVol ?? 0;

  const oiCW = payload?.majors.majorPosOi ?? volCW;
  const oiPW = payload?.majors.majorNegOi ?? volPW;
  const oiZG = payload
    ? Number(((oiCW + oiPW) / 2).toFixed(2))
    : volZG;
  const netOi = payload?.sumGexOi ?? 0;

  const isReplayingOrHistory = replayIndex !== null || historyDate !== null;
  // Live: ticking wall clock with seconds. Replay/history: timestamp of the shown frame.
  const shownTs =
    isReplayingOrHistory && activePoint ? activePoint.timestamp : nowSec;
  const mounted = nowSecState !== null || isReplayingOrHistory;
  const dateStr = historyDate
    ? historyDate
    : !mounted
    ? "—"
    : formatClock(shownTs, settings, { seconds: false, date: true }).split(",")[0];
  const timeStr = mounted
    ? formatClock(shownTs, settings, {
        seconds: settings.showSeconds,
        zoneName: true,
      })
    : "—";
  const feedTs = payload?.timestamp
    ? formatClock(payload.timestamp, settings, { seconds: true })
    : "—";
  const convTs = payload?.futures?.convUpdatedAt
    ? formatClock(payload.futures.convUpdatedAt, settings, {
        seconds: true,
        zoneName: true,
      })
    : null;

  return (
    <aside
      style={{ "--sidebar-w": `${widthPx}px` } as React.CSSProperties}
      className="flex h-full w-[212px] shrink-0 flex-col justify-between border-l border-white/[0.08] bg-[#060910] font-mono text-xs text-[#dce3ee] sm:w-[228px] md:w-[var(--sidebar-w)]"
    >
      <div className="space-y-3.5 overflow-y-auto p-3.5">
        {/* Top Row: View Mode Title + Official Page Guide (?) + Tools + Gear */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.08] pb-2.5">
          <AppleDropdown
            value={activeTab}
            onChange={onChangeTab}
            ariaLabel="View mode"
            menuMinWidth={168}
            className="mr-auto min-w-0 max-w-full text-sm font-bold"
            options={[
              { value: "walls", label: "Z-Gamma" },
              { value: "pulse", label: "D-Pulse" },
              { value: "velocity", label: "Velocity-X" },
              { value: "radar", label: "Market Radar" },
            ]}
          />

          <button
            type="button"
            onClick={onOpenGuide}
            title="Open Official Documentation Page Guide"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenTools}
            title="Export & Level Alerts"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <a
            href="/admin"
            title="Admin Controls"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
          >
            <Settings className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Ticker & Futures Conversion Box (Exact GEXBot right panel look) */}
        <div className="space-y-2 rounded-xl border border-white/[0.09] bg-[#04060b] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase text-slate-500">ticker</span>
            <AppleDropdown
              value={ticker}
              onChange={onChangeTicker}
              ariaLabel="Select ticker"
              menuMinWidth={136}
              className="px-2 py-0.5 text-xs font-bold"
              options={tickers.map((t) => ({
                value: t.symbol,
                label: t.symbol,
              }))}
            />
            <button
              type="button"
              disabled={!hasFutures}
              onClick={onToggleFutures}
              title={
                hasFutures
                  ? "Convert prices & strikes to Futures"
                  : "Futures pair not mapped for this ticker"
              }
              className={`rounded border px-2 py-0.5 text-[10px] font-bold transition disabled:opacity-35 ${
                showFuturesOverlay && hasFutures
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]"
                  : "border-white/20 bg-white/[0.03] text-slate-300 hover:text-white"
              }`}
            >
              future conv
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
            <span className="text-[10px] text-slate-500">spot price</span>
            <span className="rounded border border-white/10 bg-[#0b101b] px-2.5 py-1 text-[11px] font-bold text-white">
              {showFuturesOverlay && payload?.futures
                ? payload.futures.contract || payload.futures.futuresSymbol
                : `${ticker} Spot`}
            </span>
          </div>
        </div>

        {/* Expiration Aggregation Stacked Rows (90d agg / latest / next) */}
        <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#04060b] text-center text-xs">
          {(
            [
              { id: "full", label: "90d (agg)", hint: "All Expirations" },
              { id: "zero", label: "latest (0DTE)", hint: "Today's Options" },
              { id: "one", label: "next (Weekly)", hint: "Next Expiry" },
            ] as const
          ).map((item, idx) => {
            const active = category === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeCategory(item.id)}
                title={item.hint}
                className={`flex w-full items-center justify-between px-3 py-2 transition ${
                  idx > 0 ? "border-t border-white/[0.07]" : ""
                } ${
                  active
                    ? "bg-[#1d9bf0]/20 font-bold text-sky-300"
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                <span className="text-[9px] font-normal text-slate-500">
                  {item.hint}
                </span>
              </button>
            );
          })}
        </div>

        {/* UPDATE Section */}
        <div className="space-y-1.5 border-t border-white/[0.08] pt-3 tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">update</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                liveSpot >= volZG
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-rose-500/15 text-rose-300"
              }`}
            >
              {liveSpot >= volZG ? "Calm (+γ)" : "Fast Swings (-γ)"}
            </span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-slate-500">date</span>
            <span className="text-slate-200">{dateStr}</span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-slate-500">time</span>
            <span className={isReplayingOrHistory ? "font-bold text-amber-300" : "text-slate-200"}>
              {timeStr}
            </span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-sky-300">
              {showFuturesOverlay && payload?.futures
                ? `${ticker} ➔ ${payload.futures.contract || payload.futures.futuresSymbol}`
                : `${ticker} spot`}
            </span>
            <span className="font-bold text-cyan-300">{fmt(liveSpot)}</span>
          </div>
          {showFuturesOverlay && payload?.futures && (
            <div className="text-right text-[10px] text-sky-300/80">
              ({payload.futures.multiplier.toFixed(4)}x{" "}
              {payload.futures.additive >= 0 ? "+" : ""}
              {payload.futures.additive.toFixed(2)})
            </div>
          )}
          {showFuturesOverlay && payload?.futures && convTs && (
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-500">conv updated</span>
              <span className="text-slate-300">{convTs}</span>
            </div>
          )}
          {!historyDate && (
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-500">feed updated</span>
              <span className="text-slate-300">{feedTs}</span>
            </div>
          )}
        </div>

        {/* VOLUME Accordion Section */}
        <div className="border-t border-white/[0.08] pt-3 tabular-nums">
          <button
            type="button"
            onClick={() => setVolOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-xs font-bold text-white">volume</span>
            <span className="flex items-center gap-1.5">
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBarSource();
                }}
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  barSource === "vol"
                    ? "bg-sky-500/20 text-sky-300"
                    : "bg-white/[0.05] text-slate-400 hover:text-white"
                }`}
              >
                {barSource === "vol" ? "PLOTTED" : "SHOW VOL"}
              </span>
              {volOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {volOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-amber-400">zero gamma</span>
                    <span className="font-bold text-amber-300">{fmt(volZG)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-emerald-400">major positive</span>
                    <span className="font-bold text-emerald-400">{fmt(volCW)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-rose-400">major negative</span>
                    <span className="font-bold text-rose-400">{fmt(volPW)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">net gex</span>
                    <span
                      className={`font-bold ${
                        netVol >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {formatCompactNumber(netVol)}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* OPEN INTEREST Accordion Section */}
        <div className="border-t border-white/[0.08] pt-3 tabular-nums">
          <button
            type="button"
            onClick={() => setOiOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-xs font-bold text-white">open interest</span>
            <span className="flex items-center gap-1.5">
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBarSource();
                }}
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  barSource === "oi"
                    ? "bg-amber-500/25 text-amber-300"
                    : "bg-white/[0.05] text-slate-400 hover:text-white"
                }`}
              >
                {barSource === "oi" ? "PLOTTED" : "PLOT OI"}
              </span>
              {oiOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {oiOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-amber-400/90">oi zero gamma</span>
                    <span className="text-amber-300">{fmt(oiZG)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-emerald-400/90">oi major pos</span>
                    <span className="text-emerald-300">{fmt(oiCW)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-rose-400/90">oi major neg</span>
                    <span className="text-rose-300">{fmt(oiPW)}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">oi net gex</span>
                    <span
                      className={
                        netOi >= 0 ? "text-emerald-300" : "text-rose-300"
                      }
                    >
                      {formatCompactNumber(netOi)}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* MAX CHANGE GEX Accordion Section (1m / 5m / 10m / 15m / 30m) */}
        {payload?.maxChange && (
          <div className="border-t border-white/[0.08] pt-3 tabular-nums">
            <button
              type="button"
              onClick={() => setMaxChangeOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="text-xs font-bold text-white">max change gex</span>
              {maxChangeOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>

            <AnimatePresence initial={false}>
              {maxChangeOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 space-y-1.5 border-t border-white/[0.06] pt-2">
                    {(
                      [
                        { label: "1 min", pair: payload.maxChange.one },
                        { label: "5 min", pair: payload.maxChange.five },
                        { label: "10 min", pair: payload.maxChange.ten },
                        { label: "15 min", pair: payload.maxChange.fifteen },
                        { label: "30 min", pair: payload.maxChange.thirty },
                      ] as const
                    ).map(({ label, pair }) => {
                      const [rawStrike, val] = pair;
                      const isPos = val >= 0;
                      const tone = isPos ? "text-emerald-400" : "text-rose-400";
                      const strikeLabel =
                        showFuturesOverlay && payload?.futures
                          ? conv(rawStrike).toFixed(2)
                          : Number.isInteger(rawStrike)
                            ? String(rawStrike)
                            : rawStrike.toFixed(2);
                      return (
                        <div
                          key={label}
                          className="grid grid-cols-12 items-center text-[11px]"
                        >
                          <span className="col-span-4 text-sky-400">{label}</span>
                          <span className={`col-span-3 text-center font-semibold ${tone}`}>
                            {strikeLabel}
                          </span>
                          <span className={`col-span-5 text-right font-semibold ${tone}`}>
                            {formatCompactNumber(val)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Bottom Compact Replay Launcher (opens draggable FloatingReplayBar) */}
      <div className="border-t border-white/[0.08] bg-[#04060b] p-3">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onJumpLive}
              title={isReplaying ? "Return to Live stream" : "Live stream active"}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                isReplaying
                  ? "bg-amber-500/20 text-amber-300"
                  : marketOpen
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-slate-500/15 text-slate-400"
              }`}
            >
              <Radio
                className={`h-3 w-3 ${
                  isReplaying || !marketOpen ? "" : "animate-pulse"
                }`}
              />
              <span>
                {isReplaying
                  ? "REPLAY"
                  : historyDate
                  ? "HIST"
                  : !market
                  ? "…"
                  : marketOpen
                  ? "LIVE"
                  : market.label}
              </span>
            </button>
            <span className="text-[10px] font-semibold text-slate-300 tabular-nums">
              {timeStr}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenReplay}
            disabled={totalFrames < 2}
            title="Open floating draggable Session Replay controls"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-bold transition disabled:opacity-40 ${
              replayOpen || isReplaying
                ? "border-sky-400/50 bg-[#1d9bf0]/25 text-sky-200"
                : "border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1]"
            }`}
          >
            <Play className="h-3 w-3 fill-current text-sky-400" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
