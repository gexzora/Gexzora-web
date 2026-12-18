"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

// Back to the previous page; falls back to the Z-Gamma page when there is no history.
export default function GlimpzBackButton() {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/classic");
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      title="Go back"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ scale: 1.05, x: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border lg:hidden border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-300 transition-colors duration-200 hover:border-sky-400/40 hover:bg-white/[0.07] hover:text-white"
    >
      <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />
      <span>Back</span>
    </motion.button>
  );
}
