"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { DeskSnapshot, Playbook } from "@/lib/monitor-logic";

function PanelCard({
  title,
  right,
  children,
  className = "",
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl border border-white/[0.08] bg-[#090d16] p-5 ${className}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

const SIZING_STYLE: Record<Playbook["sizingTone"], string> = {
  full: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  moderate: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  low: "border-slate-500/40 bg-slate-500/10 text-slate-300",
  flat: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

/** Playbook (Bias / Favor / Avoid / Targets / Sizing) + Warnings. */
export function PlaybookSection({ playbook }: { playbook: Playbook }) {
  const rows: { label: string; value: string }[] = [
    { label: "Bias", value: playbook.bias },
    { label: "Favor", value: playbook.favor },
    { label: "Avoid", value: playbook.avoid },
    { label: "Targets", value: playbook.targets },
  ];
  const hasSkip = playbook.warnings.some((w) => w.level === "skip");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
      <PanelCard
        title="Playbook"
        right={
          <span className="font-mono text-[10px] text-slate-500">
            read after the panels
          </span>
        }
      >
        <dl className="divide-y divide-white/[0.06]">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[88px_1fr] gap-3 py-2.5">
              <dt className="pt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {r.label}
              </dt>
              <dd className="text-[14px] leading-relaxed text-slate-200">
                {r.value}
              </dd>
            </div>
          ))}
          <div className="grid grid-cols-[88px_1fr] items-center gap-3 py-2.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Sizing
            </dt>
            <dd>
              <span
                className={`inline-flex rounded-lg border px-3 py-1 text-[14px] font-bold ${SIZING_STYLE[playbook.sizingTone]}`}
              >
                {playbook.sizing}
              </span>
            </dd>
          </div>
        </dl>
        <p className="mt-auto border-t border-white/[0.07] pt-3 text-xs text-slate-500">
          Sizing is a cap on your own setups, not permission to enter. Context
          only — entries come from your orderflow, never from this tool.
        </p>
      </PanelCard>

      <PanelCard
        title="Warnings / Skip triggers"
        right={
          hasSkip ? (
            <span className="rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
              ⛔ SKIP
            </span>
          ) : null
        }
      >
        {playbook.warnings.length === 0 ? (
          <p className="text-[14px] text-emerald-300">
            No warnings — clean read.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {playbook.warnings.map((w, i) => (
              <li
                key={i}
                className={`rounded-lg border px-3 py-2 text-[13px] leading-relaxed ${
                  w.level === "skip"
                    ? "border-rose-500/35 bg-rose-500/[0.07] text-rose-200"
                    : "border-amber-500/30 bg-amber-500/[0.06] text-amber-100"
                }`}
              >
                <span className="mr-1.5">{w.level === "skip" ? "⛔" : "⚠"}</span>
                {w.text}
              </li>
            ))}
          </ul>
        )}
        {hasSkip && (
          <p className="mt-auto pt-3 text-xs text-slate-500">
            A firing skip trigger means the GEX thesis is void, whatever the
            other panels show.
          </p>
        )}
      </PanelCard>
    </div>
  );
}

type DeskResponse = {
  note: string;
  source: "ai" | "rules";
  generatedAt: number;
  cooldownUntil: number | null;
};

/** One-line AI desk note. The model only ever sees the rule engine's snapshot. */
export function DeskNoteCard({ snapshot }: { snapshot: DeskSnapshot | null }) {
  const [res, setRes] = useState<DeskResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lastSentRef = useRef<DeskSnapshot | null>(null);

  const cooldownLeft =
    res?.cooldownUntil && res.cooldownUntil > now
      ? Math.ceil((res.cooldownUntil - now) / 1000)
      : 0;

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cooldownLeft]);

  const generate = async () => {
    if (!snapshot || loading || cooldownLeft > 0) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/monitor/desk-note", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          snapshot,
          previous: lastSentRef.current,
        }),
        cache: "no-store",
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || "Desk note unavailable");
        return;
      }
      lastSentRef.current = snapshot;
      setRes(data as DeskResponse);
      setNow(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  const mm = Math.floor(cooldownLeft / 60);
  const ss = String(cooldownLeft % 60).padStart(2, "0");

  return (
    <PanelCard
      title="AI Desk Note"
      className="mb-4"
      right={
        res ? (
          <span className="font-mono text-[10px] text-slate-500">
            {res.source === "ai" ? "AI · describes engine" : "rules headline"}
          </span>
        ) : null
      }
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="min-w-0 flex-1 text-[16px] leading-relaxed text-slate-100">
          {res ? (
            res.note
          ) : (
            <span className="text-slate-500">
              Tap generate for a one-line re-orientation on the current state.
            </span>
          )}
        </p>
        <div className="flex shrink-0 flex-col items-start gap-1.5 md:items-end">
          <button
            type="button"
            onClick={generate}
            disabled={!snapshot || loading || cooldownLeft > 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[12px] font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className={`h-3.5 w-3.5 ${loading ? "animate-pulse" : ""}`} />
            {loading
              ? "Generating…"
              : res
              ? cooldownLeft > 0
                ? `Regenerate in ${mm}:${ss}`
                : "Regenerate"
              : "Generate desk note"}
          </button>
          {error && <span className="text-[11px] text-rose-300">{error}</span>}
        </div>
      </div>
      <p className="mt-4 border-t border-white/[0.07] pt-3 text-xs text-slate-500">
        Descriptive only — no levels, no entries, no signals. Verify against
        Regime, Walls and Flow.
      </p>
    </PanelCard>
  );
}
