import { NextRequest, NextResponse } from "next/server";
import { checkAdmin } from "@/lib/admin-auth";
import { getTicketAdmin } from "@/lib/tickets-store";
import { draftReply } from "@/lib/ticket-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// AI-written reply draft for the admin to edit and send
export async function POST(req: NextRequest) {
  const auth = checkAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "AI is not configured." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const t = getTicketAdmin(String(body.id || ""));
  if (!t) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  const draft = await draftReply(t);
  if (!draft) {
    return NextResponse.json({ error: "Could not draft a reply. Try again." }, { status: 502 });
  }
  return NextResponse.json({ draft });
}
