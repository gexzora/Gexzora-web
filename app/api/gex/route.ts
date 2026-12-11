import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/alerts-engine";
import { getAdminConfig } from "@/lib/config-store";
import { getGexData } from "@/lib/gexbot-client";
import { recordSnapshotIfDue } from "@/lib/history-store";
import type { GexCategory, GexPackage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cfg = await getAdminConfig();
    if (cfg.maintenanceMode) {
      return NextResponse.json(
        {
          error: "Terminal is currently in maintenance mode.",
          maintenanceMode: true,
          announcementBanner: cfg.announcementBanner,
        },
        { status: 503 }
      );
    }

    const { user, plan, sessionValid, sessionError, authProvider } =
      await getSessionUser();
    if (!sessionValid) {
      return NextResponse.json(
        {
          error:
            sessionError || "Session expired. Please sign in again.",
          authError: true,
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const requestedTicker = (searchParams.get("ticker") || "SPX").toUpperCase();
    const rawPkg = searchParams.get("pkg");
    const pkgParam: GexPackage =
      rawPkg === "state"
        ? "state"
        : rawPkg === "orderflow"
        ? "orderflow"
        : "classic";
    const catParam = searchParams.get("category");
    const category: GexCategory =
      catParam === "one" || catParam === "full" ? catParam : "zero";

    const enabledTickers = cfg.tickers.filter((t) => t.enabled);
    const planAllowedTickers =
      plan.allowedTickers[0] === "*"
        ? enabledTickers
        : enabledTickers.filter((t) =>
            (plan.allowedTickers as string[]).includes(t.symbol)
          );

    const allowedList =
      planAllowedTickers.length > 0 ? planAllowedTickers : enabledTickers;
    const tickerLockedByPlan =
      plan.allowedTickers[0] !== "*" &&
      !allowedList.some((t) => t.symbol === requestedTicker);

    const activeTicker = allowedList.some((t) => t.symbol === requestedTicker)
      ? requestedTicker
      : allowedList[0]?.symbol || "SPX";

    const canMetric = (m: string) => plan.allowedMetrics.includes(m);

    const effectiveFeatures = {
      ...cfg.features,
      classicGex: cfg.features.classicGex && canMetric("classicGex"),
      stateGex: cfg.features.stateGex && canMetric("stateGex"),
      dex: cfg.features.dex && canMetric("dex"),
      vanna: cfg.features.vanna && canMetric("vanna"),
      charm: cfg.features.charm && canMetric("charm"),
      maxChange: cfg.features.maxChange && canMetric("maxChange"),
      intradayFlow: cfg.features.intradayFlow && canMetric("intradayFlow"),
      futuresConversion:
        cfg.features.futuresConversion && canMetric("futuresConversion"),
      aiSummary: cfg.features.aiSummary && canMetric("aiSummary"),
      alerts: cfg.features.alerts && canMetric("alerts"),
    };

    const pkg: GexPackage =
      pkgParam === "state" && !effectiveFeatures.stateGex
        ? "classic"
        : pkgParam === "orderflow" && !effectiveFeatures.intradayFlow
        ? "classic"
        : pkgParam;

    const rawPayload = await getGexData(activeTicker, pkg, category);

    await recordSnapshotIfDue(rawPayload);
    await evaluateAlerts(rawPayload.ticker, rawPayload.spot);

    const payload = {
      ...rawPayload,
      strikes: rawPayload.strikes.map((s) => ({
        ...s,
        dex: effectiveFeatures.dex ? s.dex : 0,
        vanna: effectiveFeatures.vanna ? s.vanna : 0,
        charm: effectiveFeatures.charm ? s.charm : 0,
      })),
      futures: effectiveFeatures.futuresConversion
        ? rawPayload.futures
        : undefined,
      intradayFlow: effectiveFeatures.intradayFlow
        ? rawPayload.intradayFlow
        : [],
      aiSummary: effectiveFeatures.aiSummary ? rawPayload.aiSummary : "",
    };

    return NextResponse.json({
      payload,
      authContext: {
        authenticated: Boolean(user),
        user: user ? sanitizeUser(user) : null,
        plan,
        authProvider,
        tickerLockedByPlan,
        requestedTicker,
      },
      publicConfig: {
        dataMode: cfg.dataMode,
        hasApiKey: Boolean(cfg.gexbotApiKey.trim()),
        rthPollSeconds: Math.max(
          cfg.rthPollSeconds,
          plan.delaySeconds > 60 ? 15 : cfg.rthPollSeconds
        ),
        features: effectiveFeatures,
        announcementBanner: cfg.announcementBanner,
        tickers: allowedList,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load GEX data",
      },
      { status: 500 }
    );
  }
}
