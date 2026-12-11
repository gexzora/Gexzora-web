import { NextRequest, NextResponse } from "next/server";
import {
  getAdminConfig,
  getUpstreamHealth,
  maskApiKey,
  saveAdminConfig,
} from "@/lib/config-store";
import { clearGexCache } from "@/lib/gexbot-client";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_SECRET || "admin123";
  const provided = req.headers.get("x-admin-secret") || "";
  return provided === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized admin request" },
      { status: 401 }
    );
  }
  const [cfg, health] = await Promise.all([
    getAdminConfig(),
    getUpstreamHealth(),
  ]);
  return NextResponse.json({
    config: {
      ...cfg,
      gexbotApiKey: maskApiKey(cfg.gexbotApiKey),
      hasApiKey: Boolean(cfg.gexbotApiKey.trim()),
    },
    health,
  });
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized admin request" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const current = await getAdminConfig();

    const patch: Record<string, unknown> = { ...body };
    delete patch.clearApiKey;

    if (body.clearApiKey === true) {
      patch.gexbotApiKey = "";
    } else if (typeof body.gexbotApiKey === "string") {
      const trimmed = body.gexbotApiKey.trim();
      if (trimmed.includes("••••")) {
        delete patch.gexbotApiKey;
      } else {
        patch.gexbotApiKey = trimmed;
      }
    }

    if (
      typeof patch.gexbotApiKey === "string" &&
      patch.gexbotApiKey.length > 0 &&
      current.announcementBanner.text.includes("Demo Simulation Mode") &&
      !body.announcementBanner
    ) {
      patch.announcementBanner = {
        ...current.announcementBanner,
        enabled: false,
      };
    }

    const updated = await saveAdminConfig(patch, "ADMIN", "UPDATE_SETTINGS");
    clearGexCache();
    const health = await getUpstreamHealth();

    return NextResponse.json({
      config: {
        ...updated,
        gexbotApiKey: maskApiKey(updated.gexbotApiKey),
        hasApiKey: Boolean(updated.gexbotApiKey.trim()),
      },
      health,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid config payload" },
      { status: 400 }
    );
  }
}
