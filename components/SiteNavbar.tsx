"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Layers,
  Menu,
  X,
} from "lucide-react";
import GexzoraBrand from "./GexzoraBrand";
import { ThemeToggleButton } from "./ThemeProvider";
import { INDICATOR_CATEGORIES } from "@/lib/indicators-catalog";

interface SiteNavbarProps {
  subtitle?: string;
}

export default function SiteNavbar({
  subtitle = "GEX + ORDERFLOW SUITE",
}: SiteNavbarProps) {
  const pathname = usePathname() || "/";
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileIndicatorsOpen, setMobileIndicatorsOpen] = useState(true);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPlatformActive =
    pathname.startsWith("/classic") ||
    pathname.startsWith("/state") ||
    pathname.startsWith("/orderflow") ||
    pathname.startsWith("/radar") ||
    pathname.startsWith("/monitor");
  const isIndicatorsActive = pathname.startsWith("/indicators");
  const isPricingActive = pathname.startsWith("/billing");
  const isDocsActive = pathname.startsWith("/docs");
  const isSupportActive = pathname.startsWith("/support");
  const isLoginActive = pathname.startsWith("/login");

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setDropdownOpen(false);
    }, 140);
  };

  const navLinkClass = (active: boolean) =>
    `transition ${
      active ? "font-semibold text-white" : "text-slate-400 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#04060b]/85 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="shrink-0">
          <GexzoraBrand subtitle={subtitle} />
        </Link>

        {/* Primary Desktop Navigation: Platform, Indicators (Dropdown), Pricing, Documentation, Login */}
        <nav
          aria-label="Primary Navigation"
          className="hidden min-w-0 items-center gap-3 font-mono text-[10px] tracking-normal md:flex lg:gap-5 lg:text-[11px] lg:tracking-wider xl:gap-7"
        >
          <Link href="/classic" className={navLinkClass(isPlatformActive)}>
            PLATFORM
          </Link>

          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <button
              type="button"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              onClick={() => setDropdownOpen((v) => !v)}
              className={`inline-flex items-center gap-1 transition ${
                isIndicatorsActive
                  ? "font-semibold text-sky-300"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <span>INDICATORS</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  dropdownOpen ? "rotate-180 text-sky-400" : "text-slate-500"
                }`}
              />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  role="menu"
                  aria-label="Indicators Marketplace Categories"
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-0 top-full z-50 mt-2.5 w-72 origin-top-left rounded-xl border border-white/[0.1] bg-[#070b14]/95 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl"
                >
                  <Link
                    href="/indicators"
                    role="menuitem"
                    onClick={() => setDropdownOpen(false)}
                    className="mb-1 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-white/[0.07]"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5 text-sky-400" />
                      All Indicators Marketplace
                    </span>
                    <ArrowRight className="h-3 w-3 text-slate-400" />
                  </Link>
                  <div className="space-y-0.5">
                    {INDICATOR_CATEGORIES.map((cat) => {
                      const catActive = pathname.startsWith(`/indicators/${cat.slug}`);
                      return (
                        <Link
                          key={cat.slug}
                          href={`/indicators/${cat.slug}`}
                          role="menuitem"
                          onClick={() => setDropdownOpen(false)}
                          className={`block rounded-lg px-3 py-2 transition ${
                            catActive
                              ? "bg-[#1d9bf0]/15 text-sky-300"
                              : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                          }`}
                        >
                          <div className="font-sans text-xs font-semibold">
                            {cat.name}
                          </div>
                          <div className="mt-0.5 font-sans text-[11px] text-slate-400">
                            {cat.tagline}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link href="/#pricing" className={navLinkClass(isPricingActive)}>
            PRICING
          </Link>

          <Link href="/docs" className={navLinkClass(isDocsActive)}>
            DOCUMENTATION
          </Link>

          <Link href="/support" className={navLinkClass(isSupportActive)}>
            SUPPORT
          </Link>

          <Link href="/login" className={navLinkClass(isLoginActive)}>
            LOGIN
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 font-mono text-xs">
          <ThemeToggleButton />
          <Link
            href="/classic"
            className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-400/50 bg-gradient-to-r from-[#1d9bf0] to-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-[0_0_24px_rgba(29,155,240,0.35)] transition hover:brightness-110 sm:px-3 sm:text-sm lg:px-4 lg:text-base"
          >
            <span>OPEN TERMINAL</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-2 text-slate-300 hover:text-white md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#060911] px-4 py-4 font-mono text-xs md:hidden">
          <div className="space-y-1">
            <Link
              href="/classic"
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2 ${
                isPlatformActive ? "bg-white/[0.06] text-white" : "text-slate-300"
              }`}
            >
              PLATFORM
            </Link>

            <div>
              <button
                type="button"
                onClick={() => setMobileIndicatorsOpen((v) => !v)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 ${
                  isIndicatorsActive ? "text-sky-300" : "text-slate-300"
                }`}
              >
                <span>INDICATORS</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    mobileIndicatorsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {mobileIndicatorsOpen && (
                <div className="mt-1 space-y-1 border-l border-white/10 pl-4 ml-3">
                  <Link
                    href="/indicators"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-1.5 text-[11px] text-slate-300 hover:text-white"
                  >
                    All Indicators
                  </Link>
                  {INDICATOR_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/indicators/${cat.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-lg px-3 py-1.5 text-[11px] ${
                        pathname.startsWith(`/indicators/${cat.slug}`)
                          ? "font-semibold text-sky-300"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/#pricing"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-slate-300"
            >
              PRICING
            </Link>

            <Link
              href="/docs"
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2 ${
                isDocsActive ? "bg-white/[0.06] text-white" : "text-slate-300"
              }`}
            >
              DOCUMENTATION
            </Link>

            <Link
              href="/support"
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2 ${
                isSupportActive ? "bg-white/[0.06] text-white" : "text-slate-300"
              }`}
            >
              SUPPORT
            </Link>

            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2 ${
                isLoginActive ? "bg-white/[0.06] text-white" : "text-slate-300"
              }`}
            >
              LOGIN
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
