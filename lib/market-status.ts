"use client";

import { useEffect, useState } from "react";

/** The recorded-history UI is hidden until a real history source exists. */
export const HISTORY_UI_ENABLED = false;

export type MarketPhase = "open" | "pre" | "after" | "closed";

export interface MarketStatus {
  phase: MarketPhase;
  /** Short badge text */
  label: string;
  /** One-line explanation for tooltips */
  hint: string;
}

const etParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** US equity/index options session in New York time (holidays not modelled). */
export function getMarketStatus(now: Date = new Date()): MarketStatus {
  const parts = etParts.formatToParts(now);
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "";
  const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const mins = hh * 60 + mm;

  if (wd === "Sat" || wd === "Sun") {
    return { phase: "closed", label: "MARKET CLOSED", hint: "Weekend — market opens Monday 9:30 am ET" };
  }
  if (mins >= 9 * 60 + 30 && mins < 16 * 60) {
    return { phase: "open", label: "LIVE", hint: "Market is open (9:30 am – 4:00 pm ET)" };
  }
  if (mins >= 4 * 60 && mins < 9 * 60 + 30) {
    return { phase: "pre", label: "PRE-MARKET", hint: "Market opens at 9:30 am ET" };
  }
  if (mins >= 16 * 60 && mins < 20 * 60) {
    return { phase: "after", label: "AFTER HOURS", hint: "Regular session ended at 4:00 pm ET" };
  }
  return { phase: "closed", label: "MARKET CLOSED", hint: "Market opens 9:30 am ET" };
}

/** Client-only (null until mounted so SSR and first render match). */
export function useMarketStatus(): MarketStatus | null {
  const [status, setStatus] = useState<MarketStatus | null>(null);
  useEffect(() => {
    const tick = () => setStatus(getMarketStatus());
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, []);
  return status;
}
