import { NextResponse } from "next/server";
import { getAdminConfig } from "@/lib/config-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = await getAdminConfig();
  return NextResponse.json({
    dataMode: cfg.dataMode,
    hasApiKey: Boolean(cfg.gexbotApiKey.trim()),
    features: cfg.features,
    indicators: cfg.indicators,
    tickers: cfg.tickers.filter((t) => t.enabled),
    plans: cfg.plans,
    announcementBanner: cfg.announcementBanner,
  });
}
