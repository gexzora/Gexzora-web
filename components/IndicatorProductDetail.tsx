"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  Globe,
  Image as ImageIcon,
  Layers,
  PlayCircle,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  getCategoryMeta,
  type IndicatorProduct,
} from "@/lib/indicators-catalog";
import SiteNavbar from "./SiteNavbar";
import GexzoraBrand from "./GexzoraBrand";
import SocialLinks from "./SocialLinks";

interface IndicatorProductDetailProps {
  product: IndicatorProduct;
}

export default function IndicatorProductDetail({
  product,
}: IndicatorProductDetailProps) {
  const category = getCategoryMeta(product.category);

  return (
    <div className="relative min-h-screen bg-[#030407] text-[#dce3ee]">
      <div className="pointer-events-none fixed inset-0 bg-obsidian-grid opacity-50" />
      <SiteNavbar subtitle="INDICATORS MARKETPLACE" />

      <main className="relative z-10 mx-auto max-w-6xl space-y-12 px-4 py-10">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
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
        </div>

        {/* 1. Product Name and Overview + 10. Purchase / Get Started CTA */}
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-white/[0.08] bg-[#070a10] p-7 lg:grid-cols-12">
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
              {product.name}
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {product.overview}
            </p>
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
              <Link
                href={product.ctaHref}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-4 py-2.5 font-mono text-xs font-bold text-white shadow-[0_0_20px_rgba(29,155,240,0.3)] transition hover:brightness-110"
              >
                {product.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/login"
                className="block w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-center font-mono text-xs text-slate-300 hover:text-white"
              >
                Sign In to Account
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Product Screenshots */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
            <ImageIcon className="h-4 w-4" />
            Product Screenshots
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {product.screenshots.map((shot) => (
              <div
                key={shot.title}
                className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-4"
              >
                <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#04060b] px-4 text-center">
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-300">
                      {shot.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {shot.caption}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Demonstration Videos */}
        <section className="space-y-4">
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

        {/* 4. Key Features & 5. Technical Specifications */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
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
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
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
          </div>
        </section>

        {/* 6. Platform Compatibility & 7. Supported Markets / Instruments */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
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
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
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
          </div>
        </section>

        {/* 9. Installation Instructions */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#070a10] p-6">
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
      </main>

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
      </footer>
    </div>
  );
}
