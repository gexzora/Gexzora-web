"use client";

import React from "react";
import type { Playbook } from "@/lib/monitor-logic";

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
            general rules, not a forecast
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
              Clarity
            </dt>
            <dd>
              <span
                className={`inline-flex rounded-lg border px-3 py-1 text-[13px] font-bold ${SIZING_STYLE[playbook.sizingTone]}`}
              >
                {playbook.sizing}
              </span>
            </dd>
          </div>
        </dl>
        <p className="mt-auto border-t border-white/[0.07] pt-3 text-xs text-slate-500">
          Levels and distances are calculated from live numbers. The Bias, Favor
          and Avoid lines are general rules of thumb for each regime. Entries
          come from your own orderflow.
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
