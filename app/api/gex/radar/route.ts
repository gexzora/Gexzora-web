import { NextRequest, NextResponse } from "next/server";
import { getAdminConfig } from "@/lib/config-store";
import { getGexData } from "@/lib/gexbot-client";
import type { GexCategory, GexPackage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cfg = await getAdminConfig();
    if (cfg.maintenanceMode) {
      return NextResponse.json(
        { error: "Maintenance mode active", maintenanceMode: true },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawPkg = searchParams.get("pkg");
    const pkgParam: GexPackage =
      rawPkg === "state" && cfg.features.stateGex
        ? "state"
        : rawPkg === "orderflow"
        ? "orderflow"
        : "classic";
    const catParam = searchParams.get("category");
    const category: GexCategory =
      catParam === "one" || catParam === "full" ? catParam : "zero";

    const enabledTickers = cfg.tickers.filter((t) => t.enabled);
    const items = await Promise.all(
      enabledTickers.map(async (t) => {
        const data = await getGexData(t.symbol, pkgParam, category);
        return {
          symbol: t.symbol,
          name: t.name,
          category: t.category,
          featured: t.featured,
          source: data.source,
          spot: data.spot,
          zeroGamma: data.majors.zeroGamma,
          callWall: data.majors.callWall,
          putWall: data.majors.putWall,
          sumGexVol: data.sumGexVol,
          sumGexOi: data.sumGexOi,
          regime: data.regime,
          strikes: data.strikes,
          futures: cfg.features.futuresConversion ? data.futures : undefined,
        };
      })
    );

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load radar" },
      { status: 500 }
    );
  }
}
