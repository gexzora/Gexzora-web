"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Pause,
  Play,
  Radio,
  SkipBack,
  X,
} from "lucide-react";
import type { PlaybackSpeed } from "./PlaybackBar";

interface FloatingReplayBarProps {
  open: boolean;
  onClose: () => void;
  totalFrames: number;
  activeFrameIdx: number;
  isReplaying: boolean;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  timeStr: string;
  onSelectReplayIndex: (idx: number | null) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onJumpLive: () => void;
  onJumpLast30m?: () => void;
}

export default function FloatingReplayBar({
  open,
  onClose,
  totalFrames,
  activeFrameIdx,
  isReplaying,
  isPlaying,
  speed,
  timeStr,
  onSelectReplayIndex,
  onTogglePlay,
  onCycleSpeed,
  onJumpLive,
  onJumpLast30m,
}: FloatingReplayBarProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = dragRef.current;
      if (!st) return;
      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      const panelW = panelRef.current?.offsetWidth ?? 340;
      const panelH = panelRef.current?.offsetHeight ?? 130;
      const maxX = Math.max(8, window.innerWidth - panelW - 8);
      const maxY = Math.max(8, window.innerHeight - panelH - 8);
      setPos({
        x: Math.max(8, Math.min(maxX, st.origX + dx)),
        y: Math.max(8, Math.min(maxY, st.origY + dy)),
      });
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  if (!open) return null;

  const handleStartDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
  };

  const stepBy = (delta: number) => {
    if (totalFrames === 0) return;
    const next = activeFrameIdx + delta;
    if (next >= totalFrames - 1) {
      onJumpLive();
      return;
    }
    onSelectReplayIndex(Math.max(0, next));
  };

  const pct =
    totalFrames > 1
      ? Math.round((activeFrameIdx / (totalFrames - 1)) * 100)
      : 100;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Draggable Session Replay Controls"
      style={
        pos
          ? { left: pos.x, top: pos.y }
          : undefined
      }
      className={`fixed z-50 w-[332px] rounded-2xl border border-white/15 bg-[#080c15]/95 p-3 font-mono text-xs text-slate-200 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl select-none sm:w-[368px] ${
        pos ? "" : "bottom-5 left-1/2 -translate-x-1/2"
      }`}
    >
      {/* Draggable Header + X Close Button */}
      <div
        onPointerDown={handleStartDrag}
        className="mb-2.5 flex cursor-grab items-center justify-between border-b border-white/[0.08] pb-2 active:cursor-grabbing"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal className="h-3.5 w-3.5 text-slate-500" />
          <button
            type="button"
            onClick={onJumpLive}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              isReplaying
                ? "bg-amber-500/20 text-amber-300"
                : "bg-emerald-500/15 text-emerald-300"
            }`}
          >
            <Radio className="h-3 w-3" />
            <span>{isReplaying ? "REPLAY" : "LIVE"}</span>
          </button>
          <button
            type="button"
            onClick={onCycleSpeed}
            title="Cycle replay speed"
            className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-bold text-sky-300 hover:bg-white/[0.08]"
          >
            {speed}x
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-200 tabular-nums">
            {timeStr}
          </span>
          <button
            type="button"
            onClick={onClose}
            title="Close Replay popup"
            aria-label="Close Replay popup"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrubber Slider */}
      <div className="relative my-2 flex items-center">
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
          aria-label="Replay Slider"
          min={0}
          max={Math.max(0, totalFrames - 1)}
          value={activeFrameIdx}
          disabled={totalFrames < 2}
          onChange={(e) => {
            const idx = Number(e.target.value);
            if (idx >= totalFrames - 1) onJumpLive();
            else onSelectReplayIndex(idx);
          }}
          className="absolute inset-0 h-5 w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {/* Transport Controls */}
      <div className="flex items-center justify-between pt-1 text-slate-300">
        <button
          type="button"
          disabled={totalFrames < 2}
          onClick={() => onSelectReplayIndex(0)}
          title="Start of Session"
          className="rounded p-1 hover:bg-white/10 hover:text-white disabled:opacity-35"
        >
          <SkipBack className="h-3.5 w-3.5" />
        </button>
        {onJumpLast30m && (
          <button
            type="button"
            disabled={totalFrames < 2}
            onClick={onJumpLast30m}
            title="Jump to Last 30 Minutes"
            className="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-35"
          >
            30m
          </button>
        )}
        <button
          type="button"
          disabled={totalFrames < 2 || activeFrameIdx <= 0}
          onClick={() => stepBy(-1)}
          title="Previous Frame"
          className="rounded p-1 hover:bg-white/10 hover:text-white disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={totalFrames < 2}
          onClick={onTogglePlay}
          title={isPlaying ? "Pause Replay" : "Play Session Replay"}
          className="flex h-7 w-12 items-center justify-center rounded-lg bg-[#1d9bf0] text-white shadow-[0_0_14px_rgba(29,155,240,0.35)] hover:brightness-110 disabled:opacity-35"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
        </button>
        <button
          type="button"
          disabled={totalFrames < 2 || !isReplaying}
          onClick={() => stepBy(1)}
          title="Next Frame"
          className="rounded p-1 hover:bg-white/10 hover:text-white disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={!isReplaying}
          onClick={onJumpLive}
          title="Jump to Live"
          className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
            isReplaying
              ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
              : "text-slate-600"
          }`}
        >
          LIVE
        </button>
      </div>
    </div>
  );
}
