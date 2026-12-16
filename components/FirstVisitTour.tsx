"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "gexzora.tourSeen.v1";

const STEPS = [
  {
    title: "Ceiling and floor",
    text: "The green line is the ceiling and the red line is the floor. Price often slows down near them.",
  },
  {
    title: "Flip line",
    text: "Above the yellow flip line the market is usually calmer. Below it, moves can be faster.",
  },
  {
    title: "Not sure what to do?",
    text: "Open Gexzora Glimpz for a plain-language plan, or press Guide on any page for examples.",
  },
];

export default function FirstVisitTour() {
  const pathname = usePathname() || "/";
  const [step, setStep] = useState<number | null>(null);
  const eligible = pathname.startsWith("/classic") || pathname.startsWith("/monitor");

  useEffect(() => {
    try {
      if (eligible && !localStorage.getItem(KEY)) setStep(0);
    } catch {
      // Storage blocked: skip the tour.
    }
  }, [eligible]);

  if (!eligible || step === null) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setStep(null);
  };
  const last = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-label="Quick tour"
      className="fixed bottom-20 left-3 z-[60] w-[300px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-sky-400/40 bg-[#0a101d] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)] lg:bottom-5 lg:left-5"
    >
      <div className="text-[11px] font-semibold text-sky-300">
        Step {step + 1} of {STEPS.length}
      </div>
      <h2 className="mt-1 text-sm font-bold text-white">{STEPS[step].title}</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{STEPS[step].text}</p>
      <div className="mt-3 flex justify-between text-xs">
        <button type="button" onClick={close} className="text-slate-400 hover:text-white">
          Skip
        </button>
        <button
          type="button"
          onClick={() => (last ? close() : setStep(step + 1))}
          className="rounded-lg bg-[#1d9bf0] px-3 py-1.5 font-bold text-white hover:brightness-110"
        >
          {last ? "Got it" : "Next"}
        </button>
      </div>
    </div>
  );
}
