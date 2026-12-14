"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  r: number;
  alpha: number;
  hue: "sky" | "cyan" | "emerald" | "slate";
}

export default function AntigravityFieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const isLight = theme === "light";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = Math.min(48, Math.max(26, Math.floor((width * height) / 30000)));
    const hues: Particle["hue"][] = ["sky", "cyan", "sky", "emerald", "slate"];

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const baseVx = (Math.random() - 0.5) * 0.28;
      // Gentle upward antigravity drift
      const baseVy = -(0.12 + Math.random() * 0.26);
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: baseVx,
        vy: baseVy,
        baseVx,
        baseVy,
        r: 1.1 + Math.random() * 1.9,
        alpha: 0.25 + Math.random() * 0.5,
        hue: hues[i % hues.length],
      };
    });

    const pointer = { x: -9999, y: -9999, active: false };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;

    const colorFor = (hue: Particle["hue"], alpha: number) => {
      if (isLight) {
        if (hue === "sky") return `rgba(2, 132, 199, ${alpha * 0.7})`;
        if (hue === "cyan") return `rgba(14, 165, 233, ${alpha * 0.65})`;
        if (hue === "emerald") return `rgba(16, 185, 129, ${alpha * 0.55})`;
        return `rgba(71, 85, 105, ${alpha * 0.35})`;
      }
      if (hue === "sky") return `rgba(56, 189, 248, ${alpha})`;
      if (hue === "cyan") return `rgba(34, 211, 238, ${alpha * 0.9})`;
      if (hue === "emerald") return `rgba(52, 211, 153, ${alpha * 0.75})`;
      return `rgba(203, 213, 225, ${alpha * 0.55})`;
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Cursor radial antigravity aura
      if (pointer.active) {
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          170
        );
        grad.addColorStop(
          0,
          isLight ? "rgba(14, 165, 233, 0.08)" : "rgba(56, 189, 248, 0.09)"
        );
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      const repelRadius = 145;
      const linkRadius = 115;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReduced) {
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0.01 && distSq < repelRadius * repelRadius) {
              const dist = Math.sqrt(distSq);
              const force = ((repelRadius - dist) / repelRadius) * 0.55;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          // Gently relax back toward natural upward antigravity drift
          p.vx += (p.baseVx - p.vx) * 0.035;
          p.vy += (p.baseVy - p.vy) * 0.035;

          p.x += p.vx;
          p.y += p.vy;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          } else if (p.y > height + 12) {
            p.y = -12;
          }
          if (p.x < -12) p.x = width + 12;
          else if (p.x > width + 12) p.x = -12;
        }

        // Draw subtle constellation links
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const lx = p.x - q.x;
          const ly = p.y - q.y;
          const dSq = lx * lx + ly * ly;
          if (dSq < linkRadius * linkRadius) {
            const dist = Math.sqrt(dSq);
            const lineAlpha = (1 - dist / linkRadius) * (isLight ? 0.14 : 0.18);
            ctx.strokeStyle = isLight
              ? `rgba(2, 132, 199, ${lineAlpha})`
              : `rgba(56, 189, 248, ${lineAlpha})`;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        // Draw glowing node
        ctx.fillStyle = colorFor(p.hue, p.alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [isLight]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
