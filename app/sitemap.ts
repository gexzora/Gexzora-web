import type { MetadataRoute } from "next";
import { INDICATOR_CATEGORIES, INDICATOR_PRODUCTS } from "@/lib/indicators-catalog";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3050";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "", "/classic", "/state", "/orderflow", "/radar", "/monitor", "/indicators", "/docs",
    "/terms", "/privacy", "/risk", "/support",
    ...INDICATOR_CATEGORIES.map((c) => `/indicators/${c.slug}`),
    ...INDICATOR_PRODUCTS.map((p) => `/indicators/${p.category}/${p.slug}`),
  ];
  return pages.map((p) => ({ url: `${BASE}${p}` }));
}
