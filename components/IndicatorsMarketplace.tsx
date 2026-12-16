"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Layers,
  Monitor,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { GexTerminalPayload } from "@/lib/types";
import {
  INDICATOR_CATEGORIES,
  INDICATOR_PRODUCTS,
  getCategoryMeta,
  type IndicatorCategorySlug,
} from "@/lib/indicators-catalog";
import SiteNavbar from "./SiteNavbar";
import GexzoraBrand from "./GexzoraBrand";
import LegalLinks from "@/components/LegalLinks";
import SocialLinks from "./SocialLinks";
import IndicatorVisualPreview from "./IndicatorVisualPreview";
import {
  KineticWords,
  ScrollProgressBeam,
  SpotlightCard,
} from "./MotionPrimitives";

interface IndicatorsMarketplaceProps {
  activeCategory?: IndicatorCategorySlug;
}

export default function IndicatorsMarketplace({
  activeCategory,
}: IndicatorsMarketplaceProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    IndicatorCategorySlug | undefined
  >(activeCategory);
  const [symbol, setSymbol] = useState<"SPX" | "NDX">("SPX");
  const [payload, setPayload] = useState<GexTerminalPayload | null>(null);
  const [copied, setCopied] = useState<"csv" | "url" | null>(null);

  useEffect(() => {
    setSelectedCategory(activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      const match = path.match(/^\/indicators\/([^/]+)$/);
      const slug = match?.[1] as IndicatorCategorySlug | undefined;
      if (
        slug &&
        INDICATOR_CATEGORIES.some((c) => c.slug === slug)
      ) {
        setSelectedCategory(slug);
      } else {
        setSelectedCategory(undefined);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const switchCategory = (
    e: React.MouseEvent,
    slug?: IndicatorCategorySlug
  ) => {
    e.preventDefault();
    setSelectedCategory(slug);
    const nextUrl = slug ? `/indicators/${slug}` : "/indicators";
    if (typeof window !== "undefined" && window.location.pathname !== nextUrl) {
      window.history.pushState(null, "", nextUrl);
    }
  };

  const categoryMeta = selectedCategory
    ? getCategoryMeta(selectedCategory)
    : undefined;

  const visibleCategories = selectedCategory
    ? INDICATOR_CATEGORIES.filter((c) => c.slug === selectedCategory)
    : INDICATOR_CATEGORIES;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(
          `/api/gex?ticker=${symbol}&pkg=classic&category=zero`,
          { cache: "no-store" }
        );
        if (!active || !res.ok) return;
        const g = await res.json();
        setPayload(g.payload || null);
      } catch {
        // ignore transient network errors
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [symbol]);

  const futuresSymbol =
    payload?.futures?.futuresSymbol || (symbol === "SPX" ? "ES" : "NQ");
  const basis = payload?.futures?.basis ?? (symbol === "SPX" ? 14.25 : 62.5);
  const fCall = payload
    ? (payload.majors.callWall + basis).toFixed(2)
    : "—";
  const fZero = payload
    ? (payload.majors.zeroGamma + basis).toFixed(2)
    : "—";
  const fPut = payload
    ? (payload.majors.putWall + basis).toFixed(2)
    : "—";

  const csvString = `Symbol,CallWall,ZeroGamma,PutWall,Basis,Source\n${futuresSymbol},${fCall},${fZero},${fPut},${basis},${payload?.source || "DEMO"}`;

  const copyCsv = () => {
    navigator.clipboard.writeText(csvString);
    setCopied("csv");
    setTimeout(() => setCopied(null), 1800);
  };

  const copyFeedUrl = () => {
    const url = `${window.location.origin}/api/gex?ticker=${symbol}&pkg=classic&category=zero`;
    navigator.clipboard.writeText(url);
    setCopied("url");
    setTimeout(() => setCopied(null), 1800);
  };

  const downloadCsv = () => {
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gexzora-${futuresSymbol.toLowerCase()}-levels.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative min-h-screen bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-50" />
      <SiteNavbar subtitle="INDICATORS MARKETPLACE" />

      <main className="relative z-10 mx-auto max-w-7xl space-y-14 px-4 py-12">
        {/* Marketplace Hero Header */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-10 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCategory ?? "all-hero"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300">
                  <Layers className="h-3.5 w-3.5" />
                  {categoryMeta
                    ? `GEXZORA INDICATORS • ${categoryMeta.name.toUpperCase()}`
                    : "GEXZORA INDICATORS MARKETPLACE"}
                </div>
                <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                  <KineticWords
                    immediate
                    className="text-chrome"
                    text={
                      categoryMeta
                        ? categoryMeta.name
                        : "Trading Indicators & Algorithms."
                    }
                  />
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                  {categoryMeta
                    ? categoryMeta.description
                    : "Modular desktop indicators, Pine Script overlays, and systematic trading strategies built for ATAS, NinjaTrader 8, and TradingView."}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <Link
              href="/classic"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-slate-200 transition hover:bg-white/[0.08]"
            >
              <Monitor className="h-3.5 w-3.5 text-sky-400" />
              Open GEX Platform
            </Link>
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-slate-200 transition hover:bg-white/[0.08]"
            >
              Documentation
            </Link>
          </div>
        </motion.section>

        {/* Category Filter Navigation */}
        <section aria-label="Indicator Categories">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/indicators"
              onClick={(e) => switchCategory(e, undefined)}
              className={`relative rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition-colors ${
                !selectedCategory
                  ? "border-sky-400/60 text-white"
                  : "border-white/10 bg-[#070a10] text-slate-400 hover:text-white"
              }`}
            >
              {!selectedCategory && (
                <motion.span
                  layoutId="indicator-category-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#1d9bf0]/20 shadow-[0_0_20px_rgba(29,155,240,0.22)]"
                />
              )}
              <span className="relative z-10">All Categories</span>
            </Link>
            {INDICATOR_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  href={`/indicators/${cat.slug}`}
                  onClick={(e) => switchCategory(e, cat.slug)}
                  className={`relative rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? "border-sky-400/60 text-white"
                      : "border-white/10 bg-[#070a10] text-slate-400 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="indicator-category-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#1d9bf0]/20 shadow-[0_0_20px_rgba(29,155,240,0.22)]"
                    />
                  )}
                  <span className="relative z-10">{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Marketplace Category Sections & Product Cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedCategory ?? "all-categories"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-14"
          >
            {visibleCategories.map((cat) => {
              const products = INDICATOR_PRODUCTS.filter(
                (p) => p.category === cat.slug
              );
              return (
                <section key={cat.slug} className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-3">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-sky-400">
                        {cat.platformBadge}
                      </span>
                      <h2 className="mt-1 font-display text-2xl font-bold text-white">
                        {cat.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        {cat.description}
                      </p>
                    </div>
                    {!selectedCategory && (
                      <Link
                        href={`/indicators/${cat.slug}`}
                        onClick={(e) => switchCategory(e, cat.slug)}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-300 hover:text-white"
                      >
                        View {cat.name}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {products.map((product, idx) => (
                    <SpotlightCard
                      key={product.slug}
                      delay={idx * 0.06}
                      className="flex flex-col justify-between p-6"
                    >
                      <div>
                        {/* Animated Visual Preview for Every Product */}
                        <div className="mb-4">
                          <IndicatorVisualPreview product={product} compact />
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                            {product.platformLabel}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">
                            {product.statusLabel}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-lg font-bold text-white">
                          {product.name}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {product.tagline}
                        </p>

                        <ul className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-3 text-xs text-slate-300">
                          {product.keyFeatures.slice(0, 3).map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 border-t border-white/[0.07] pt-4">
                        <div className="font-mono text-[11px] text-slate-400">
                          {product.pricingPlaceholder}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Link
                            href={`/indicators/${product.category}/${product.slug}`}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1d9bf0] px-4 py-2 font-mono text-xs font-bold text-white transition hover:brightness-110"
                          >
                            View Product
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              </section>
            );
          })}
          </motion.div>
        </AnimatePresence>

        {/* Preserved ES/NQ Futures Level Bridge */}
        <section
          id="bridge"
          className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-400">
                <Terminal className="h-3.5 w-3.5" />
                Live Basis Level Bridge
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {symbol} → {futuresSymbol} Futures Export
              </h2>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              {(["SPX", "NDX"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSymbol(s)}
                  className={`relative rounded-lg px-3 py-1.5 font-bold transition-colors ${
                    symbol === s
                      ? "text-white"
                      : "border border-white/10 bg-black/40 text-slate-400 hover:text-white"
                  }`}
                >
                  {symbol === s && (
                    <motion.span
                      layoutId="bridge-symbol-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#1d9bf0]"
                    />
                  )}
                  <span className="relative z-10">{s}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3">
              <div className="text-[10px] text-slate-500">CALL WALL ({futuresSymbol})</div>
              <div className="mt-1 text-base font-bold text-emerald-400">{fCall}</div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3">
              <div className="text-[10px] text-slate-500">ZERO FLIP ({futuresSymbol})</div>
              <div className="mt-1 text-base font-bold text-amber-300">{fZero}</div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3">
              <div className="text-[10px] text-slate-500">PUT WALL ({futuresSymbol})</div>
              <div className="mt-1 text-base font-bold text-rose-400">{fPut}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.08]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied === "csv" ? "Copied CSV" : "Copy CSV"}
              </button>
              <button
                type="button"
                onClick={copyFeedUrl}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.08]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied === "url" ? "Copied URL" : "Feed URL"}
              </button>
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d9bf0]/20 border border-sky-400/40 px-3 py-2 text-xs text-sky-300 hover:bg-[#1d9bf0]/30"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.07] bg-[#030407] py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
          <GexzoraBrand subtitle="INDICATORS MARKETPLACE" />
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
            <span>Informational analytics & software tools — not financial advice.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-slate-400">
            <SocialLinks />
            <Link href="/classic" className="hover:text-white">
              Platform
            </Link>
            <Link href="/indicators" className="hover:text-white">
              Indicators
            </Link>
            <Link href="/docs" className="hover:text-white">
              Documentation
            </Link>
          </div>
        </div>
        <LegalLinks />
      </footer>
    </div>
  );
}
