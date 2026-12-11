"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Radio,
  SkipBack,
} from "lucide-react";
import type { IntradayFlowPoint } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

export type PlaybackSpeed = 0.5 | 1 | 2 | 5;

interface PlaybackBarProps {
  ticker: string;
  basis?: number;
  points: IntradayFlowPoint[];
  replayIndex: number | null;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  onSelectIndex: (idx: number | null) => void;
  onTogglePlay: () => void;
  onChangeSpeed: (s: PlaybackSpeed) => void;
  onJumpLive: () => void;
  docked?: boolean;
}

export default function PlaybackBar({
  ticker,
  basis = 0,
  points,
  replayIndex,
  isPlaying,
  speed,
  onSelectIndex,
  onTogglePlay,
  onChangeSpeed,
  onJumpLive,
  docked = false,
}: PlaybackBarProps) {
  const total = points.length;
  const isReplaying = replayIndex !== null;
  const activeIdx =
    isReplaying && total > 0
      ? Math.max(0, Math.min(total - 1, replayIndex))
      : Math.max(0, total - 1);

  const activePoint = total > 0 ? points[activeIdx] : undefined;
  const pct =
    total > 1 ? Math.round((activeIdx / (total - 1)) * 100) : 100;

  const firstTime = points[0]?.timeLabel || "--:--";
  const lastTime = points[total - 1]?.timeLabel || "LIVE";

  const stepBy = (delta: number) => {
    if (total === 0) return;
    const next = activeIdx + delta;
    if (next >= total - 1) {
      onJumpLive();
      return;
    }
    onSelectIndex(Math.max(0, next));
  };

  return (
    <div
      className={
        docked
          ? "border-t border-white/[0.08] bg-[#060910] px-3.5 py-2"
          : "rounded-xl border border-white/[0.09] bg-[#060910] px-3.5 py-2"
      }
    >
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Playback Transport */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/50 p-0.5">
            <button
              type="button"
              disabled={total < 2}
              onClick={() => onSelectIndex(0)}
              title="Restart session"
              className="rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={total < 2 || activeIdx <= 0}
              onClick={() => stepBy(-1)}
              title="Back 1 bar"
              className="rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={total < 2}
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1 rounded-md bg-[#1d9bf0] px-2.5 py-1 font-mono text-[10px] font-bold text-white hover:brightness-110 disabled:opacity-40"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3 w-3 fill-current" />
                  <span>PAUSE</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  <span>{isReplaying ? "RESUME" : "PLAY REPLAY"}</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={total < 2 || !isReplaying}
              onClick={() => stepBy(1)}
              title="Forward 1 bar"
              className="rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {isReplaying && (
            <button
              type="button"
              onClick={onJumpLive}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Radio className="h-3 w-3" />
              <span>BACK TO LIVE</span>
            </button>
          )}

          <div className="flex items-center rounded-lg border border-white/10 bg-black/50 p-0.5 font-mono text-[10px]">
            {([1, 2, 5] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSpeed(s)}
                className={`rounded px-2 py-0.5 font-semibold ${
                  speed === s
                    ? "bg-[#1d9bf0]/25 text-sky-300"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Center: Smooth Scrubber Bar */}
        <div className="flex flex-1 items-center gap-3 lg:px-4">
          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
            {firstTime}
          </span>
          <div className="relative flex flex-1 items-center">
            <div className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  isReplaying
                    ? "bg-amber-400"
                    : "bg-gradient-to-r from-[#1d9bf0] to-emerald-400"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <input
              type="range"
              aria-label="Session Playback Timeline"
              min={0}
              max={Math.max(0, total - 1)}
              value={activeIdx}
              disabled={total < 2}
              onChange={(e) => {
                const idx = Number(e.target.value);
                if (idx >= total - 1) onJumpLive();
                else onSelectIndex(idx);
              }}
              className="absolute inset-0 h-5 w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
          </div>
          <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
            {isReplaying && activePoint
              ? `${activePoint.timeLabel} (${activeIdx + 1}/${total})`
              : lastTime}
          </span>
        </div>

        {/* Right: Snapshot Price & Net Flow */}
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          {activePoint && (
            <>
              <span className="text-slate-400">
                {ticker}{" "}
                <strong className="text-amber-300">
                  {((activePoint.close ?? activePoint.spot) + basis).toFixed(2)}
                </strong>
              </span>
              {Math.abs(activePoint.netGexVol) >= 0.01 && (
                <span className="text-slate-400">
                  Flow{" "}
                  <strong
                    className={
                      activePoint.netGexVol >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }
                  >
                    {formatCompactNumber(activePoint.netGexVol)}
                  </strong>
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
