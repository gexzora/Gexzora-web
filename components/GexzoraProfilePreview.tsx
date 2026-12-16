"use client";

import React from "react";
import { motion } from "framer-motion";

interface GexzoraProfilePreviewProps {
  compact?: boolean;
}

const PROFILE_ROWS = [
  { w: 22, zone: "outer" },
  { w: 34, zone: "outer" },
  { w: 48, zone: "outer" },
  { w: 66, zone: "va", label: "VAH" },
  { w: 82, zone: "va" },
  { w: 94, zone: "poc", label: "POC" },
  { w: 76, zone: "va" },
  { w: 62, zone: "va" },
  { w: 71, zone: "va" },
  { w: 80, zone: "va" },
  { w: 58, zone: "va", label: "VAL" },
  { w: 36, zone: "outer" },
  { w: 26, zone: "outer" },
  { w: 18, zone: "outer" },
];

export default function GexzoraProfilePreview({
  compact = false,
}: GexzoraProfilePreviewProps) {
  const rows = compact ? PROFILE_ROWS.slice(1, 13) : PROFILE_ROWS;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#050811] ${
        compact ? "p-3.5" : "p-6"
      }`}
    >
      <motion.div
        animate={{ opacity: [0.65, 1, 0.65] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_45%,rgba(29,155,240,0.18),transparent_62%)]"
      />

      <div className="relative flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1d9bf0] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1d9bf0]" />
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
            GEXZORA PROFILE • NT8
          </span>
        </div>
        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
          VP + TPO + ORDER FLOW
        </span>
      </div>

      <div className="relative space-y-1.5">
        {rows.map((row, idx) => {
          const barClass =
            row.zone === "poc"
              ? "bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.45)]"
              : row.zone === "va"
                ? "bg-[#1d9bf0]"
                : "bg-slate-600/60";

          return (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1">
                <motion.div
                  initial={{ scaleX: 0, opacity: 0.4 }}
                  whileInView={{ scaleX: 1, opacity: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.03,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ width: `${row.w}%`, transformOrigin: "left center" }}
                  className={`${compact ? "h-1.5" : "h-2.5"} rounded-sm ${barClass}`}
                />
              </div>

              {row.label ? (
                <motion.div
                  initial={{ opacity: 0, x: 6 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.35, delay: 0.25 + idx * 0.02 }}
                  className="flex w-20 items-center gap-1.5"
                >
                  <span
                    className={`h-px flex-1 border-t border-dashed ${
                      row.zone === "poc"
                        ? "border-amber-400/80"
                        : "border-slate-400/60"
                    }`}
                  />
                  <span
                    className={`font-mono text-[9px] font-bold ${
                      row.zone === "poc" ? "text-amber-300" : "text-slate-300"
                    }`}
                  >
                    {row.label}
                  </span>
                </motion.div>
              ) : (
                <div className="w-20" />
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="relative mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4">
          {[
            "Volume Profile",
            "TPO Market Profile",
            "Delta / CVD",
            "Naked POC",
            "Range Profile (Alt)",
            "Session Replay",
          ].map((pill, idx) => (
            <motion.span
              key={pill}
              initial={{ opacity: 0, y: 6 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.3, delay: 0.25 + idx * 0.04 }}
              className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] text-sky-200"
            >
              {pill}
            </motion.span>
          ))}
        </div>
      )}
    </div>
  );
}
