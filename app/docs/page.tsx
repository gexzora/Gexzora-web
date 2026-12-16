import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Layers, Monitor, Terminal } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import GexzoraBrand from "@/components/GexzoraBrand";
import LegalLinks from "@/components/LegalLinks";
import SocialLinks from "@/components/SocialLinks";
import {
  KineticWords,
  ScrollProgressBeam,
  SpotlightCard,
} from "@/components/MotionPrimitives";

export default function DocumentationPage() {
  const sections = [
    {
      icon: Monitor,
      title: "GEXZORA Platform",
      badge: "Web Terminal",
      desc: "Real-time gamma exposure analytics across Z-Gamma, D-Pulse, Velocity-X, Market Radar, and Gexzora Glimpz.",
      links: [
        { label: "Open Z-Gamma (/classic)", href: "/classic" },
        { label: "Open D-Pulse (/state)", href: "/state" },
        { label: "Open Velocity-X (/orderflow)", href: "/orderflow" },
        { label: "Open Gexzora Glimpz (/monitor)", href: "/monitor" },
      ],
    },
    {
      icon: Layers,
      title: "Indicator Marketplace",
      badge: "ATAS • NT8 • TV",
      desc: "Desktop indicators, Pine Script overlays, and systematic strategies organized by trading platform.",
      links: [
        { label: "ATAS Indicators", href: "/indicators/atas" },
        { label: "GEXZORA Profile (NT8)", href: "/indicators/ninjatrader-8/gexzora-profile" },
        { label: "NinjaTrader 8 Add-Ons", href: "/indicators/ninjatrader-8" },
        { label: "TradingView Pine Scripts", href: "/indicators/tradingview" },
        { label: "Strategies & Algorithms", href: "/indicators/strategies" },
      ],
    },
    {
      icon: Terminal,
      title: "ES / NQ Futures Basis Bridge",
      badge: "CSV & Endpoint",
      desc: "Convert SPX and NDX options gamma walls into ES and NQ futures price levels for desktop charting.",
      links: [
        { label: "Open Basis Bridge (/indicators#bridge)", href: "/indicators#bridge" },
      ],
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-50" />
      <SiteNavbar subtitle="DOCUMENTATION" />

      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-4 py-12">
        <div className="border-b border-white/[0.08] pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300">
            <BookOpen className="h-3.5 w-3.5" />
            GEXZORA DOCUMENTATION
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
            <KineticWords
              immediate
              className="text-chrome"
              text="Platform & Indicator Guides"
            />
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Reference documentation for the GEXZORA Web Platform, desktop indicator installation, and futures basis conversion.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {sections.map((sec, idx) => {
            const Icon = sec.icon;
            return (
              <SpotlightCard
                key={sec.title}
                delay={idx * 0.08}
                className="flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-sky-400" />
                    <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {sec.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-white">
                    {sec.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {sec.desc}
                  </p>
                </div>

                <div className="mt-6 space-y-2 border-t border-white/[0.07] pt-4 font-mono text-xs">
                  {sec.links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/40 px-3 py-2 text-slate-300 transition hover:border-sky-500/40 hover:text-white"
                    >
                      <span>{l.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-sky-400" />
                    </Link>
                  ))}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/[0.07] bg-[#030407] py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <GexzoraBrand subtitle="DOCUMENTATION" />
          <SocialLinks />
          <span className="font-mono text-xs text-slate-500">
            GEXZORA Trading Technology
          </span>
        </div>
        <LegalLinks />
      </footer>
    </div>
  );
}
