"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";

export function ScrollProgressBeam() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-sky-500 via-[#1d9bf0] to-cyan-300 shadow-[0_0_12px_rgba(29,155,240,0.8)]"
    />
  );
}

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  delay?: number;
}

export function SpotlightCard({
  children,
  className = "",
  glowColor = "rgba(29, 155, 240, 0.16)",
  delay = 0,
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, opacity: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  };

  return (
    <motion.div
      ref={divRef}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{
        y: -4,
        transition: { type: "spring", stiffness: 320, damping: 24 },
      }}
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((c) => ({ ...c, opacity: 0 }))}
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090f]/90 backdrop-blur-xl transition-colors duration-300 hover:border-sky-500/35 will-change-transform ${className}`}
    >
      {/* Dynamic cursor spotlight */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300"
        style={{
          opacity: coords.opacity,
          background: `radial-gradient(380px circle at ${coords.x}px ${coords.y}px, ${glowColor}, transparent 70%)`,
        }}
      />
      {/* Top specular chrome hairline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-60" />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

interface KineticWordsProps {
  text: string;
  className?: string;
  delay?: number;
  immediate?: boolean;
}

/** Antigravity-style masked word-by-word kinetic rise + blur-clear reveal */
export function KineticWords({
  text,
  className = "",
  delay = 0,
  immediate = false,
}: KineticWordsProps) {
  const words = text.split(" ");
  return (
    <motion.span
      className="inline-flex flex-wrap gap-x-[0.26em]"
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: { once: true, amount: "some" },
          })}
    >
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <motion.span
            className={`inline-block will-change-transform ${className}`}
            variants={{
              hidden: { y: "100%", opacity: 0 },
              visible: {
                y: "0%",
                opacity: 1,
                transition: {
                  duration: 0.42,
                  delay: delay + idx * 0.038,
                  ease: [0.22, 1, 0.36, 1],
                },
              },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

interface RotatingPhraseProps {
  phrases: string[];
  className?: string;
  intervalMs?: number;
}

/** Smooth vertical masked phrase morph for hero kinetic headline */
export function RotatingPhrase({
  phrases,
  className = "",
  intervalMs = 2800,
}: RotatingPhraseProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (phrases.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % phrases.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [phrases.length, intervalMs]);

  return (
    <span className="inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={phrases[index]}
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-block will-change-transform ${className}`}
        >
          {phrases[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface TypewriterPrintProps {
  text: string;
  startDelayMs?: number;
  charMs?: number;
  className?: string;
  showCursor?: boolean;
  onComplete?: () => void;
}

/** Smooth rAF-driven character-by-character printing text reveal */
export function TypewriterPrint({
  text,
  startDelayMs = 320,
  charMs = 20,
  className = "",
  showCursor = true,
  onComplete,
}: TypewriterPrintProps) {
  const [shownCount, setShownCount] = useState(0);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setStarted(true);
      setShownCount(text.length);
      setDone(true);
      onComplete?.();
      return;
    }

    setShownCount(0);
    setStarted(false);
    setDone(false);

    let rafId = 0;
    let startTime = 0;
    let lastCount = 0;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const nextCount = Math.min(text.length, Math.floor(elapsed / charMs) + 1);
      if (nextCount !== lastCount) {
        lastCount = nextCount;
        setShownCount(nextCount);
      }
      if (nextCount >= text.length) {
        setDone(true);
        onComplete?.();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startTimer = setTimeout(() => {
      setStarted(true);
      rafId = window.requestAnimationFrame(tick);
    }, startDelayMs);

    return () => {
      clearTimeout(startTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [text, startDelayMs, charMs]);

  return (
    <span className={className}>
      {text.slice(0, shownCount)}
      {showCursor && started && !done && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[0.9em] w-[2.5px] translate-y-[0.08em] animate-pulse bg-sky-400"
        />
      )}
    </span>
  );
}
