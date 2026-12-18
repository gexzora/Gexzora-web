"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Gauge } from "lucide-react";

// Glimpz shortcut for narrow screens, where the header's mode tabs are hidden.
export default function GlimpzNavLink() {
  const pathname = usePathname();
  if (pathname?.startsWith("/monitor")) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className="flex lg:hidden"
    >
      <Link
        href="/monitor"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/25 bg-amber-400/5 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-300/90 transition-colors duration-200 hover:border-amber-400/50 hover:bg-amber-400/15 hover:text-amber-200"
      >
        <Gauge className="h-3.5 w-3.5 text-amber-400" />
        <span>Glimpz</span>
      </Link>
    </motion.div>
  );
}
