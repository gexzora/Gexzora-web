import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { syncLocalDataToSupabase } from "@/lib/config-store";
import { getSupabaseStatus } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_SECRET || "admin123";
  return (req.headers.get("x-admin-secret") || "") === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const refresh = req.nextUrl.searchParams.get("refresh") === "1";
  const status = await getSupabaseStatus(refresh);

  let schemaSql = "";
  try {
    const sqlPath = path.join(process.cwd(), "supabase", "schema.sql");
    if (fs.existsSync(sqlPath)) {
      schemaSql = fs.readFileSync(sqlPath, "utf-8");
    }
  } catch {
    // Ignore SQL read errors
  }

  return NextResponse.json({ status, schemaSql });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await syncLocalDataToSupabase();
  const status = await getSupabaseStatus(true);
  return NextResponse.json({
    ...result,
    status,
  });
}
