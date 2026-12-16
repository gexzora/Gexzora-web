"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Gauge, Layers, LayoutGrid } from "lucide-react";

const TABS = [
  { href: "/monitor", label: "Today", icon: Gauge },
  { href: "/classic", label: "Levels", icon: BarChart3 },
  { href: "/state", label: "Strikes", icon: Layers },
  { href: "/orderflow", label: "Flow", icon: Activity },
  { href: "/radar", label: "Radar", icon: LayoutGrid },
];

export default function PlatformTabBar() {
  const pathname = usePathname() || "/";
  const show = TABS.some((t) => pathname.startsWith(t.href));

  useEffect(() => {
    document.body.classList.toggle("has-tabbar", show);
    return () => document.body.classList.remove("has-tabbar");
  }, [show]);

  if (!show) return null;

  return (
    <nav
      aria-label="Platform pages"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[#060910] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              active ? "text-sky-300" : "text-slate-400"
            }`}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
