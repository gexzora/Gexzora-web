import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, getAuditLogs } from "@/lib/config-store";
import { clearGexCache } from "@/lib/gexbot-client";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_SECRET || "admin123";
  return (req.headers.get("x-admin-secret") || "") === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const logs = await getAuditLogs();
  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  if (body.action === "CLEAR_CACHE") {
    clearGexCache();
    const logs = await appendAuditLog(
      "ADMIN",
      "CLEAR_CACHE",
      "Flushed backend GEX cache"
    );
    return NextResponse.json({ ok: true, logs });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
