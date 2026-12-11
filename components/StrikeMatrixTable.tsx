"use client";

import React, { useMemo, useState } from "react";
import { BellPlus } from "lucide-react";
import type { FeatureFlags, MajorLevels, StrikeData } from "@/lib/types";
import { formatCompactNumber } from "./StrikeProfileChart";

interface StrikeMatrixTableProps {
  strikes: StrikeData[];
  spot: number;
  majors: MajorLevels;
  features?: FeatureFlags;
  basis?: number;
  multiplier?: number;
  onSelectStrikeAlert?: (strikePrice: number) => void;
}

type SortKey =
  | "strike"
  | "callGexVol"
  | "putGexVol"
  | "netGexVol"
  | "netGexOi"
  | "dex"
  | "vanna"
  | "charm";

export default function StrikeMatrixTable({
  strikes,
  spot,
  majors,
  features,
  basis = 0,
  multiplier = 1,
  onSelectStrikeAlert,
}: StrikeMatrixTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("strike");
  const [asc, setAsc] = useState(false);

  const sorted = useMemo(() => {
    return [...strikes].sort((a, b) =>
      asc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]
    );
  }, [strikes, sortKey, asc]);

  const maxGex = useMemo(
    () => Math.max(1, ...strikes.map((s) => Math.abs(s.netGexVol))),
    [strikes]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setAsc((v) => !v);
    else {
      setSortKey(key);
      setAsc(false);
    }
  };

  const Th = ({ id, label }: { id: SortKey; label: string }) => (
    <th
      onClick={() => toggleSort(id)}
      className="cursor-pointer select-none whitespace-nowrap px-3 py-2 text-right font-semibold hover:text-white"
    >
      {label}
      {sortKey === id ? (asc ? " ↑" : " ↓") : ""}
    </th>
  );

  return (
    <div className="h-full overflow-auto bg-[#040508]">
      <table className="w-full min-w-[640px] border-collapse text-left font-mono text-[11px] tabular-nums">
        <thead className="sticky top-0 z-20 border-b border-[#171c26] bg-[#080a0f] text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th
              onClick={() => toggleSort("strike")}
              className="sticky left-0 z-30 cursor-pointer bg-[#080a0f] px-3 py-2 font-semibold hover:text-white"
            >
              Price {sortKey === "strike" ? (asc ? "↑" : "↓") : ""}
            </th>
            <th className="px-3 py-2 text-right font-semibold">Away %</th>
            <Th id="netGexVol" label="Today Flow (γ)" />
            <Th id="netGexOi" label="Open Pos (OI)" />
            {features?.dex !== false && <Th id="dex" label="Direction (DEX)" />}
            {features?.vanna !== false && <Th id="vanna" label="Fear (Vanna)" />}
            {features?.charm !== false && <Th id="charm" label="Decay (Charm)" />}
            <th className="px-3 py-2 text-right font-semibold">Key Level</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0f131c]">
          {sorted.map((s) => {
            const distPct = ((s.strike - spot) / spot) * 100;
            const isCW = s.strike === majors.callWall;
            const isPW = s.strike === majors.putWall;
            const isZero = Math.abs(s.strike - majors.zeroGamma) < 2;
            const heatAlpha = Math.min(0.28, (Math.abs(s.netGexVol) / maxGex) * 0.28);
            const heatBg =
              s.netGexVol >= 0
                ? `rgba(16, 185, 129, ${heatAlpha.toFixed(2)})`
                : `rgba(244, 63, 94, ${heatAlpha.toFixed(2)})`;
            const displayStrike =
              multiplier !== 1 || basis !== 0
                ? (s.strike * multiplier + basis).toFixed(2)
                : String(s.strike);

            return (
              <tr
                key={s.strike}
                onClick={() => onSelectStrikeAlert?.(Number(displayStrike))}
                className="group cursor-pointer transition-colors hover:bg-[#0e131e]"
              >
                <td className="sticky left-0 z-10 bg-[#040508] px-3 py-2 font-bold text-white group-hover:bg-[#0e131e]">
                  <span className="inline-flex items-center gap-1.5">
                    {displayStrike}
                    {onSelectStrikeAlert && (
                      <BellPlus className="hidden h-3 w-3 text-sky-400 group-hover:inline" />
                    )}
                  </span>
                </td>
                <td className="px-3 py-2 text-right text-slate-400">
                  {distPct >= 0 ? "+" : ""}
                  {distPct.toFixed(2)}%
                </td>
                <td
                  style={{ backgroundColor: heatBg }}
                  className={`px-3 py-2 text-right font-semibold ${
                    s.netGexVol >= 0 ? "text-emerald-200" : "text-rose-200"
                  }`}
                >
                  {formatCompactNumber(s.netGexVol)}
                </td>
                <td
                  className={`px-3 py-2 text-right ${
                    s.netGexOi >= 0 ? "text-emerald-400/80" : "text-rose-400/80"
                  }`}
                >
                  {formatCompactNumber(s.netGexOi)}
                </td>
                {features?.dex !== false && (
                  <td className="px-3 py-2 text-right text-sky-300">
                    {formatCompactNumber(s.dex)}
                  </td>
                )}
                {features?.vanna !== false && (
                  <td className="px-3 py-2 text-right text-indigo-300">
                    {formatCompactNumber(s.vanna)}
                  </td>
                )}
                {features?.charm !== false && (
                  <td className="px-3 py-2 text-right text-amber-300">
                    {formatCompactNumber(s.charm)}
                  </td>
                )}
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {isCW ? (
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      TOP CEILING
                    </span>
                  ) : isPW ? (
                    <span className="rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                      BOTTOM FLOOR
                    </span>
                  ) : isZero ? (
                    <span className="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                      FLIP LINE
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-600">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
