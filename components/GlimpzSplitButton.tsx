"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, BarChart3, Columns2, Layers, LayoutGrid } from "lucide-react";

type Mod = "walls" | "pulse" | "velocity" | "radar";

const OPTIONS: { id: Mod; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "walls", label: "Z-Gamma", icon: BarChart3 },
  { id: "pulse", label: "D-Pulse", icon: Layers },
  { id: "velocity", label: "Velocity-X", icon: Activity },
  { id: "radar", label: "Market Radar", icon: LayoutGrid },
];

// Same "Pick Tab #2 to Split" menu as the terminal; Glimpz is the first pane.
export default function GlimpzSplitButton({ ticker }: { ticker: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const toggle = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      setPos({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 268)),
        top: rect.bottom + 8,
      });
    }
    setOpen((v) => !v);
  };

  const pick = (mod: Mod) => {
    setOpen(false);
    const base = {
      ticker,
      category: "zero",
      showFutures: false,
      barSource: "vol",
      showPriors: true,
      stateMetric: "net_gex",
      pulseView: "ladder",
    };
    const panes = (["monitor", mod] as const).map((module, i) => ({
      id: `${module}_${Date.now()}_${i}`,
      module,
      ...base,
    }));
    try {
      localStorage.setItem("gexzora.splitPanesV2", JSON.stringify(panes));
    } catch {
      // ignore storage errors
    }
    router.push("/classic");
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        title="Split screen with another tab (max 3 tabs)"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.04] hover:text-white"
      >
        <Columns2 className="h-3.5 w-3.5 text-slate-400" />
        <span>Split</span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              role="menu"
              aria-label="Choose Tab to Split"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{ left: pos?.left ?? 320, top: pos?.top ?? 52, transformOrigin: "top left" }}
              className="fixed z-50 w-64 rounded-xl border border-white/15 bg-[#080c15] p-2.5 font-mono text-[11px] shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                <span>Pick Tab #2 to Split</span>
                <span className="text-sky-300">1/3</span>
              </div>
              <div className="space-y-1">
                {OPTIONS.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => pick(m.id)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-200 transition hover:bg-white/[0.07] hover:text-white"
                    >
                      <span className="flex items-center gap-2 font-bold">
                        <Icon className="h-3.5 w-3.5 text-sky-400" />
                        {m.label}
                      </span>
                      <span className="text-[9px] text-emerald-300">+ Add</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
