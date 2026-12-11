"use client";

import React, { useRef, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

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
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((c) => ({ ...c, opacity: 0 }))}
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090f]/90 backdrop-blur-xl transition-colors duration-300 hover:border-sky-500/35 ${className}`}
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
