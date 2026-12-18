"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { MonitorModel } from "@/lib/monitor-logic";

function fmtWait(sec: number): string {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, "0")}` : `${r}s`;
}

const COOLDOWN_KEY = "gexzora.deskNoteUntil";
const DEFAULT_COOLDOWN_SEC = 300;

// Nearest supportive level each side of spot (same rule as the plain summary).
function nearestLevels(model: MonitorModel) {
  const spot = model.regime.spot;
  const above = model.walls.filter((w) => w.strike > spot);
  const below = model.walls.filter((w) => w.strike < spot);
  const ceil =
    [...above].filter((w) => w.net > 0).sort((a, b) => a.strike - b.strike)[0] ??
    [...above].sort((a, b) => a.strike - b.strike)[0];
  const floor =
    [...below].filter((w) => w.net > 0).sort((a, b) => b.strike - a.strike)[0] ??
    [...below].sort((a, b) => b.strike - a.strike)[0];
  return { ceiling: ceil?.strike, floor: floor?.strike };
}

// Glimpz AI: three-sentence desk note that only narrate the rule output above.
export default function GlimpzAiExplain({
  model,
  ticker,
  expiry,
  demo,
}: {
  model: MonitorModel;
  ticker: string;
  expiry: string;
  demo: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [stamp, setStamp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Restore a cooldown that is still running (survives page reloads)
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      if (saved > Date.now()) setUntil(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const remaining = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (until <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [until]);

  const startCooldown = (sec: number) => {
    const end = Date.now() + sec * 1000;
    setUntil(end);
    setNow(Date.now());
    try {
      localStorage.setItem(COOLDOWN_KEY, String(end));
    } catch {
      // ignore storage errors
    }
  };

  const run = async () => {
    if (loading || remaining > 0) return;
    setLoading(true);
    setError(null);
    const { ceiling, floor } = nearestLevels(model);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "glimpz",
          context: {
            ticker,
            expiry,
            state: model.regime.state,
            conviction: model.regime.conviction,
            spot: model.regime.spot,
            zeroGamma: model.regime.zeroGamma,
            ceiling,
            floor,
            signal: model.flow.signal,
            focusStrike: model.flow.focusStrike,
            demo,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.text) {
        setText(data.text);
        setStamp(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        );
        startCooldown(data.cooldownSec || DEFAULT_COOLDOWN_SEC);
      } else if (data.error === "cooldown") {
        startCooldown(data.retryAfter || DEFAULT_COOLDOWN_SEC);
        setError(data.message || "Desk note is cooling down.");
      } else if (data.error === "not_configured") {
        setError("AI desk notes are not switched on yet.");
      } else if (data.error === "invalid") {
        setError("The note did not match the rule output, so it was discarded. Try again.");
      } else if (res.status === 429) {
        setError(data.message || "AI is busy right now. Try again in a few minutes.");
      } else {
        setError(
          "Could not get a desk note. Please try again." +
            (data.detail ? ` (${data.detail})` : "")
        );
      }
    } catch {
      setError("Could not reach the AI service.");
    } finally {
      setLoading(false);
    }
  };

  const label = loading
    ? "Writing…"
    : remaining > 0
    ? `Next note in ${fmtWait(remaining)}`
    : text
    ? "Refresh note"
    : "Generate note";

  return (
    <div className="mb-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-sky-200">
          <Sparkles className="h-3.5 w-3.5 text-sky-400" />
          Glimpz AI
          {stamp && <span className="font-normal text-slate-500">· {stamp}</span>}
        </span>
        <motion.button
          type="button"
          onClick={run}
          disabled={loading || remaining > 0}
          whileHover={loading || remaining > 0 ? undefined : { scale: 1.03 }}
          whileTap={loading || remaining > 0 ? undefined : { scale: 0.96 }}
          className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-mono text-[11px] font-bold tabular-nums text-sky-200 transition-colors hover:bg-sky-500/25 disabled:opacity-60"
        >
          {label}
        </motion.button>
      </div>

      <AnimatePresence mode="wait">
        {loading && !text && (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-3 space-y-2"
          >
            <div className="h-2.5 w-full animate-pulse rounded bg-white/10" />
            <div className="h-2.5 w-5/6 animate-pulse rounded bg-white/10" />
            <div className="h-2.5 w-2/3 animate-pulse rounded bg-white/10" />
          </motion.div>
        )}
        {text && (
          <motion.p
            key={text}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-3 text-[13px] leading-relaxed text-slate-200"
          >
            {text}
          </motion.p>
        )}
        {error && (
          <motion.p
            key={error}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3 text-[11px] text-amber-300"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <p className="mt-2 text-[10px] text-slate-500">
        Narrates the rule output on this page only. It adds no levels or signals. One note
        every 5 minutes. Educational only, not financial advice.
      </p>
    </div>
  );
}
