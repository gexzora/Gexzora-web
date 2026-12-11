"use client";

import { useCallback, useEffect, useState } from "react";

export type ClassicTimeZone =
  | "America/New_York"
  | "America/Chicago"
  | "UTC"
  | "Europe/London"
  | "Asia/Kolkata"
  | "Asia/Singapore"
  | "local";

export interface ClassicSettings {
  /** Beginner-friendly view: fewer controls + plain-language summary */
  simple: boolean;
  /** Typeface for chart + panels */
  font: "sans" | "mono";
  timeZone: ClassicTimeZone;
  showSeconds: boolean;
  clock24: boolean;
  tooltip: boolean;
  grid: boolean;
  watermark: boolean;
  candleColors: "mono" | "tv";
  /** GEX bar opacity 0.3 – 1 */
  barOpacity: number;
  barThickness: "thin" | "normal" | "thick";
  showLevelLines: boolean;
}

export const DEFAULT_CLASSIC_SETTINGS: ClassicSettings = {
  simple: true,
  font: "sans",
  timeZone: "America/New_York",
  showSeconds: true,
  clock24: false,
  tooltip: true,
  grid: true,
  watermark: true,
  candleColors: "tv",
  barOpacity: 0.72,
  barThickness: "normal",
  showLevelLines: true,
};

export const TIME_ZONE_OPTIONS: { id: ClassicTimeZone; label: string }[] = [
  { id: "America/New_York", label: "New York (ET)" },
  { id: "America/Chicago", label: "Chicago (CT)" },
  { id: "UTC", label: "UTC" },
  { id: "Europe/London", label: "London" },
  { id: "Asia/Kolkata", label: "India (IST)" },
  { id: "Asia/Singapore", label: "Singapore" },
  { id: "local", label: "My device" },
];

const STORAGE_KEY = "gexzora.classic.settings.v1";

export function useClassicSettings() {
  const [settings, setSettings] = useState<ClassicSettings>(
    DEFAULT_CLASSIC_SETTINGS
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setSettings({ ...DEFAULT_CLASSIC_SETTINGS, ...JSON.parse(raw) });
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  const update = useCallback((patch: Partial<ClassicSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setSettings(DEFAULT_CLASSIC_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { settings, update, reset };
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function getFmt(
  tz: ClassicTimeZone,
  opts: { seconds: boolean; clock24: boolean; zoneName?: boolean; date?: boolean }
): Intl.DateTimeFormat {
  const key = `${tz}|${opts.seconds}|${opts.clock24}|${!!opts.zoneName}|${!!opts.date}`;
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz === "local" ? undefined : tz,
      ...(opts.date ? { month: "short", day: "numeric" } : {}),
      hour: opts.clock24 ? "2-digit" : "numeric",
      minute: "2-digit",
      ...(opts.seconds ? { second: "2-digit" } : {}),
      hour12: !opts.clock24,
      ...(opts.zoneName ? { timeZoneName: "short" } : {}),
    });
    fmtCache.set(key, f);
  }
  return f;
}

/** Format unix-seconds as a clock time in the user's chosen zone. */
export function formatClock(
  unixSec: number,
  s: Pick<ClassicSettings, "timeZone" | "clock24">,
  opts: { seconds: boolean; zoneName?: boolean; date?: boolean }
): string {
  const out = getFmt(s.timeZone, {
    seconds: opts.seconds,
    clock24: s.clock24,
    zoneName: opts.zoneName,
    date: opts.date,
  }).format(new Date(unixSec * 1000));
  return s.clock24 ? out : out.replace(/\b(AM|PM)\b/, (m) => m.toLowerCase());
}
