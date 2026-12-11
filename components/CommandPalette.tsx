"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, Terminal, X } from "lucide-react";
import type { TickerConfig } from "@/lib/types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tickers: TickerConfig[];
  onSelectTicker: (symbol: string) => void;
  onSelectWorkspace: (view: "terminal" | "radar" | "matrix") => void;
}

export default function CommandPalette({
  open,
  onClose,
  tickers,
  onSelectTicker,
  onSelectWorkspace,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tickers;
    return tickers.filter(
      (t) =>
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [query, tickers]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border border-[#263042] bg-[#080a0f] shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[#181e2b] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-sky-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to ticker (SPX, QQQ, NVDA...) or view..."
            className="w-full bg-transparent font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button onClick={onClose} className="text-slate-500 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[#111520]">
          <div className="bg-[#05070b] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Active Symbols
          </div>
          {filtered.map((t) => (
            <button
              key={t.symbol}
              onClick={() => {
                onSelectTicker(t.symbol);
                onClose();
              }}
              className="flex w-full items-center justify-between px-3.5 py-2 text-left hover:bg-[#111622]"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-white">
                  {t.symbol}
                </span>
                <span className="text-xs text-slate-400">{t.name}</span>
              </div>
              <span className="border border-[#1d2433] bg-[#0b0e15] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                {t.category}
              </span>
            </button>
          ))}

          <div className="bg-[#05070b] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Workspaces
          </div>
          {(
            [
              { id: "terminal", label: "Split Terminal (Candles + Exposure Ladder)" },
              { id: "radar", label: "Multi-Ticker Wall-to-Wall Radar" },
              { id: "matrix", label: "Full Strike Chain Greeks Matrix" },
            ] as const
          ).map((w) => (
            <button
              key={w.id}
              onClick={() => {
                onSelectWorkspace(w.id);
                onClose();
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#111622]"
            >
              <Terminal className="h-3.5 w-3.5 text-sky-400" />
              {w.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
