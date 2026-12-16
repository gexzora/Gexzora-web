"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  Download,
  Globe,
  Image as ImageIcon,
  Info,
  Keyboard,
  Layers,
  Palette,
  PlayCircle,
  ShieldCheck,
  Sliders,
  Terminal,
} from "lucide-react";
import {
  getCategoryMeta,
  type IndicatorProduct,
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

interface IndicatorProductDetailProps {
  product: IndicatorProduct;
}

export default function IndicatorProductDetail({
  product,
}: IndicatorProductDetailProps) {
  const category = getCategoryMeta(product.category);

  const navSections = useMemo(() => {
    const items = [
      { id: "overview", label: "Overview" },
      { id: "preview", label: "Preview & Structure" },
      ...(product.videoPlaceholder.durationLabel.startsWith("[")
        ? []
        : [{ id: "walkthrough", label: "Walkthrough" }]),
      { id: "features-specs", label: "Features & Specs" },
      { id: "compatibility", label: "Compatibility & Markets" },
      { id: "installation", label: "Installation" },
    ];
    if (product.featureGroups && product.featureGroups.length > 0) {
      items.push({ id: "feature-guide", label: "Complete Feature Guide" });
    }
    if (product.panelMap || product.themes || product.hotkeys) {
      items.push({ id: "panel-themes", label: "Panel Map & Themes" });
    }
    return items;
  }, [product]);

  const [activeSection, setActiveSection] = useState<string>("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: 0.05 }
    );

    for (const sec of navSections) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [navSections]);

  const jumpTo = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#030407] text-[#dce3ee]">
      <ScrollProgressBeam />
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-50" />
      <SiteNavbar subtitle="INDICATORS MARKETPLACE" />

      <div className="relative z-10 mx-auto flex max-w-7xl items-start gap-8 px-4 py-10">
        {/* Sticky Side Navigation */}
        <aside className="sticky top-24 hidden w-56 shrink-0 lg:block">
          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10]/90 p-3.5 backdrop-blur-xl">
            <div className="mb-2.5 px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-sky-400">
              On This Page
            </div>
            <nav aria-label="Product sections" className="space-y-1">
              {navSections.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => jumpTo(sec.id)}
                    className={`relative flex w-full items-center rounded-lg px-2.5 py-2 text-left font-mono text-[11px] transition-colors ${
                      isActive
                        ? "font-semibold text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="product-side-nav-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-lg border border-sky-500/35 bg-[#1d9bf0]/15"
                      />
                    )}
                    <span className="relative z-10">{sec.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-white/[0.07] pt-3">
              {product.downloadFilename ? (
                <a
                  href={product.ctaHref}
                  download={product.downloadFilename}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1d9bf0] px-3 py-2 font-mono text-[11px] font-bold text-white transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .zip
                </a>
              ) : (
                <Link
                  href={product.ctaHref}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1d9bf0] px-3 py-2 font-mono text-[11px] font-bold text-white transition hover:brightness-110"
                >
                  {product.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link
                href={`/indicators/${product.category}`}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[10px] text-slate-300 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" />
                All {category?.name || product.platformLabel}
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-12">
        {/* Breadcrumb */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400"
        >
          <Link
            href="/indicators"
            className="inline-flex items-center gap-1 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Indicators
          </Link>
          <span>/</span>
          <Link
            href={`/indicators/${product.category}`}
            className="hover:text-white"
          >
            {category?.name || product.platformLabel}
          </Link>
          <span>/</span>
          <span className="text-sky-300">{product.name}</span>
        </motion.div>

        {/* 1. Product Name and Overview + 10. Purchase / Get Started CTA */}
        <motion.section
          id="overview"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="scroll-mt-24 grid grid-cols-1 gap-8 rounded-2xl border border-white/[0.08] bg-[#070a10] p-7 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-300">
                {product.platformLabel}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {product.statusLabel}
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              <KineticWords immediate text={product.name} />
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {product.overview}
            </p>
            {product.highlights && product.highlights.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {product.highlights.map((tag, idx) => (
                  <motion.span
                    key={tag}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 + idx * 0.05 }}
                    className="rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-200"
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          {/* 8. Pricing & Subscription Information + 10. Purchase / Get Started */}
          <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#04060b] p-5 lg:col-span-4">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pricing & Subscription
              </div>
              <div className="mt-2 font-mono text-sm font-bold text-white">
                {product.pricingPlaceholder}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                {product.subscriptionNote}
              </p>
            </div>
            <div className="mt-5 space-y-2">
              {product.downloadFilename ? (
                <a
                  href={product.ctaHref}
                  download={product.downloadFilename}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-4 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_20px_rgba(29,155,240,0.3)] transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  {product.ctaLabel}
                </a>
              ) : (
                <Link
                  href={product.ctaHref}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-4 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_20px_rgba(29,155,240,0.3)] transition hover:brightness-110"
                >
                  {product.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link
                href="/login"
                className="block w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-center font-mono text-xs text-slate-300 hover:text-white"
              >
                Sign In to Account
              </Link>
            </div>
          </div>
        </motion.section>

        {/* 2. Product Preview / Structure */}
        <section id="preview" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
            <ImageIcon className="h-4 w-4" />
            Indicator Preview & Structure
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <IndicatorVisualPreview product={product} />
            </motion.div>
            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              {product.screenshots.map((shot, idx) => (
                <SpotlightCard
                  key={shot.title}
                  delay={idx * 0.08}
                  className="flex flex-1 flex-col justify-center p-5"
                >
                  <div className="font-mono text-xs font-bold text-white">
                    {shot.title}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {shot.caption}
                  </p>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Demonstration Videos */}
        {!product.videoPlaceholder.durationLabel.startsWith("[") && (
        <section id="walkthrough" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
            <PlayCircle className="h-4 w-4" />
            Demonstration Video
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-5">
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#04060b] px-4 text-center">
              <PlayCircle className="h-10 w-10 text-sky-400/80" />
              <div className="mt-3 font-display text-base font-bold text-white">
                {product.videoPlaceholder.title}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                {product.videoPlaceholder.durationLabel} —{" "}
                {product.videoPlaceholder.note}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* 4. Key Features & 5. Technical Specifications */}
        <section id="features-specs" className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard delay={0.05} className="p-6">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
              <Layers className="h-4 w-4" />
              Key Features
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              {product.keyFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          <SpotlightCard delay={0.12} className="p-6">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
              <Cpu className="h-4 w-4" />
              Technical Specifications
            </div>
            <dl className="mt-4 divide-y divide-white/[0.06] font-mono text-xs">
              {product.technicalSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <dt className="text-slate-400">{spec.label}</dt>
                  <dd className="text-right font-semibold text-white">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </SpotlightCard>
        </section>

        {/* 6. Platform Compatibility & 7. Supported Markets / Instruments */}
        <section id="compatibility" className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard delay={0.05} className="p-6">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
              <Terminal className="h-4 w-4" />
              Platform Compatibility
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {product.compatibility.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sky-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          <SpotlightCard delay={0.12} className="p-6">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
              <Globe className="h-4 w-4" />
              Supported Markets & Instruments
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {product.supportedMarkets.map((mkt) => (
                <li key={mkt} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>{mkt}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>
        </section>

        {/* 9. Installation Instructions */}
        <section id="installation" className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
            Installation Instructions
          </div>
          <ol className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {product.installationSteps.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#04060b] p-4"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1d9bf0]/20 font-mono text-xs font-bold text-sky-300">
                  {i + 1}
                </span>
                <span className="text-xs leading-relaxed text-slate-300">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* User & Feature Guide Breakdown (when provided) */}
        {product.featureGroups && product.featureGroups.length > 0 && (
          <section id="feature-guide" className="scroll-mt-24 space-y-6">
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
                Complete Feature Guide
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Everything included in {product.name}
              </h2>
            </div>

            <div className="space-y-6">
              {product.featureGroups.map((group, gIdx) => (
                <SpotlightCard
                  key={group.title}
                  delay={gIdx * 0.06}
                  className="p-6"
                >
                  <div className="border-b border-white/[0.07] pb-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-sky-400">
                      {group.eyebrow}
                    </span>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">
                      {group.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {group.subtitle}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {group.items.map((item, iIdx) => (
                      <motion.div
                        key={item.name}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.35, delay: iIdx * 0.03 }}
                        whileHover={{ y: -2 }}
                        className="rounded-xl border border-white/[0.06] border-l-2 border-l-[#1d9bf0] bg-[#04060b] p-4 transition-colors hover:border-sky-500/35"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {item.name}
                          </span>
                          {item.optional && (
                            <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-300">
                              Optional
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {item.detail}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </section>
        )}

        {/* Panel Map, Themes, Hotkeys & Notes */}
        {(product.panelMap || product.themes || product.hotkeys) && (
          <section id="panel-themes" className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {product.panelMap && (
              <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6 lg:col-span-7">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
                  <Sliders className="h-4 w-4" />
                  Floating Control Panel Map
                </div>
                <div className="mt-4 divide-y divide-white/[0.06] font-mono text-xs">
                  {product.panelMap.map((row) => (
                    <div
                      key={row.section}
                      className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <span className="font-bold text-white">{row.section}</span>
                      <span className="text-slate-400 sm:text-right">
                        {row.control}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-6 lg:col-span-5">
              {product.themes && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
                    <Palette className="h-4 w-4" />
                    Built-in Themes
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Every profile colour can also be customised individually.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.themes.map((theme) => (
                      <span
                        key={theme}
                        className="rounded-lg border border-white/10 bg-[#04060b] px-2.5 py-1 font-mono text-[11px] text-slate-200"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {product.hotkeys && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
                    <Keyboard className="h-4 w-4" />
                    Quick Shortcuts
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {product.hotkeys.map((hk) => (
                      <div
                        key={hk.keys}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <kbd className="rounded border border-white/15 bg-[#04060b] px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                          {hk.keys}
                        </kbd>
                        <span className="text-right text-slate-300">
                          {hk.action}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {(product.dataNote || product.riskNotice) && (
          <section className="space-y-3">
            {product.dataNote && (
              <div className="flex items-start gap-3 rounded-xl border border-sky-500/25 bg-sky-500/5 p-4 text-xs leading-relaxed text-slate-300">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div>
                  <span className="font-mono font-bold text-white">
                    Data Note:{" "}
                  </span>
                  {product.dataNote}
                </div>
              </div>
            )}
            {product.riskNotice && (
              <div className="rounded-xl border border-white/[0.07] bg-[#070a10] p-4 text-[11px] leading-relaxed text-slate-400">
                <span className="font-mono font-bold text-slate-300">
                  Risk Notice:{" "}
                </span>
                {product.riskNotice}
              </div>
            )}
          </section>
        )}
      </main>
      </div>

      <footer className="relative z-10 border-t border-white/[0.07] bg-[#030407] py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <GexzoraBrand subtitle="INDICATORS MARKETPLACE" />
          <div className="flex flex-wrap items-center gap-4">
            <SocialLinks />
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              <span>Informational analytics & software tools — not financial advice.</span>
            </div>
          </div>
        </div>
        <LegalLinks />
      </footer>
    </div>
  );
}
