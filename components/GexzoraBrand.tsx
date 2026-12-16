"use client";

import React from "react";

interface GexzoraBrandProps {
  compact?: boolean;
  subtitle?: string;
}

export function GexzoraMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="gzChromeTop" x1="10" y1="8" x2="54" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="45%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="gzBlueBlade" x1="16" y1="30" x2="36" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="60%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="gzChromeBot" x1="28" y1="28" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="60%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {/* Upper swept chrome chevron blade */}
      <path
        d="M12 34L27 15C28.5 13 30.8 12 33.5 12H54L47.5 19.5H34.5C33 19.5 31.8 20.1 30.8 21.3L20.5 34H12Z"
        fill="url(#gzChromeTop)"
      />
      {/* Electric blue diagonal edge */}
      <path
        d="M17 52L30 35.5C31.2 34 32.8 33 35 33H43L37 40.5H34.5L25.5 52H17Z"
        fill="url(#gzBlueBlade)"
      />
      {/* Lower interlocking chrome loop */}
      <path
        d="M35 28H53L41 44.5C39.2 47 36.8 48 33.8 48H27L32.5 41H35.5C37 41 38.2 40.3 39.2 39L43.8 33H31L35 28Z"
        fill="url(#gzChromeBot)"
      />
    </svg>
  );
}

export default function GexzoraBrand({
  compact = false,
  subtitle,
}: GexzoraBrandProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-7 w-7 items-center justify-center border border-[#222938] bg-[#06080d] shadow-[0_0_16px_rgba(29,155,240,0.12)]">
        <GexzoraMark className="h-5 w-5" />
      </div>
      <div className={`leading-none ${compact ? "hidden sm:block" : ""}`}>
        <div className="font-display text-sm font-bold tracking-[0.26em] text-chrome">
          GEXZORA
        </div>
        {!compact && (
          <div className="mt-0.5 font-mono text-[9px] tracking-[0.14em] text-slate-500">
            {subtitle || "GAMMA TERMINAL"}
          </div>
        )}
      </div>
    </div>
  );
}
