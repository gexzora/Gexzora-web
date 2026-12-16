"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Activity, BarChart3, Gauge, Layers, LayoutGrid } from "lucide-react";

// Same names and colours as the desktop platform nav.
const TABS = [
  { href: "/classic", label: "Z-Gamma", icon: BarChart3, accent: false },
  { href: "/state", label: "D-Pulse", icon: Layers, accent: false },
  { href: "/orderflow", label: "Velocity-X", icon: Activity, accent: false },
  { href: "/radar", label: "Radar", icon: LayoutGrid, accent: false },
  { href: "/monitor", label: "Glimpz", icon: Gauge, accent: true },
];

export default function PlatformTabBar() {
  return null;
}
