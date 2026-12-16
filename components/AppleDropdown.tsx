"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface AppleDropdownOption<T extends string = string> {
  value: T;
  label: string;
}

interface AppleDropdownProps<T extends string = string> {
  value: T;
  options: readonly AppleDropdownOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  menuMinWidth?: number;
}

export default function AppleDropdown<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
  menuMinWidth = 176,
}: AppleDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    minWidth: number;
    openUp: boolean;
  }>({ top: 0, left: 0, minWidth: menuMinWidth, openUp: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, menuMinWidth);
    const estHeight = Math.min(options.length * 36 + 16, 280);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estHeight + 12 && rect.top > estHeight + 12;

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8)
    );

    setCoords({
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      left,
      minWidth: width,
      openUp,
    });
  }, [menuMinWidth, options.length]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => updatePosition();

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open, updatePosition]);

  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-between gap-2 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1 text-left font-sans text-white backdrop-blur-md transition-all duration-200 hover:border-white/[0.22] hover:bg-white/[0.09] focus:border-sky-400/70 focus:outline-none ${
          open ? "border-sky-400/60 bg-white/[0.1]" : ""
        } ${className}`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ease-out ${
            open ? "rotate-180 text-sky-300" : ""
          }`}
        />
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={ariaLabel}
                initial={{
                  opacity: 0,
                  y: coords.openUp ? 6 : -6,
                  scale: 0.96,
                }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  y: coords.openUp ? 4 : -4,
                  scale: 0.97,
                }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  minWidth: coords.minWidth,
                  transformOrigin: coords.openUp ? "bottom left" : "top left",
                  zIndex: 9999,
                }}
                className="max-h-72 overflow-y-auto rounded-2xl border border-white/[0.14] bg-[#0e1420]/85 p-1.5 font-sans text-[13px] text-slate-200 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.12)]"
              >
                {options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left transition-colors duration-150 ${
                        isSelected
                          ? "bg-white/[0.11] font-semibold text-white"
                          : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <Check
                        className={`h-3.5 w-3.5 shrink-0 transition-opacity duration-150 ${
                          isSelected
                            ? "text-sky-400 opacity-100"
                            : "opacity-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
