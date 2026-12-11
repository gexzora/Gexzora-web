import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, getAdminConfig } from "@/lib/config-store";
import { testGexbotKey } from "@/lib/gexbot-client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const expected = process.env.ADMIN_SECRET || "admin123";
  if ((req.headers.get("x-admin-secret") || "") !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const cfg = await getAdminConfig();
    const candidateKey =
      typeof body.apiKey === "string" &&
      body.apiKey.trim() &&
      !body.apiKey.includes("••••")
        ? body.apiKey.trim()
        : cfg.gexbotApiKey;

    if (!candidateKey) {
      return NextResponse.json(
        { error: "No API key provided or saved to test." },
        { status: 400 }
      );
    }

    const baseUrl =
      typeof body.baseUrl === "string" && body.baseUrl.trim()
        ? body.baseUrl.trim()
        : cfg.gexbotBaseUrl;

    const result = await testGexbotKey(candidateKey, baseUrl);
    await appendAuditLog(
      "ADMIN",
      "TEST_GEXBOT_KEY",
      result.authEndpointOk
        ? `Live key verified (${result.latencyMs}ms)`
        : `Key check failed: ${result.error}`
    );

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Test failed" },
      { status: 500 }
    );
  }
}
