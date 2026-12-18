import { NextRequest, NextResponse } from "next/server";
import { checkAdmin } from "@/lib/admin-auth";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  addMessage,
  listAllTickets,
  updateTicketAdmin,
} from "@/lib/tickets-store";
import { cleanText } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = checkAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  return NextResponse.json({ tickets: listAllTickets() });
}

// Update status / priority
export async function PATCH(req: NextRequest) {
  const auth = checkAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  const status = TICKET_STATUSES.find((s) => s === body.status);
  const priority = TICKET_PRIORITIES.find((p) => p === body.priority);
  if (!id || (!status && !priority)) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }
  const t = updateTicketAdmin(id, { status, priority });
  if (!t) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  return NextResponse.json({ ticket: t });
}

// Reply as support
export async function POST(req: NextRequest) {
  const auth = checkAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  const text = cleanText(body.text, 3000).trim();
  if (!id || text.length < 2) {
    return NextResponse.json({ error: "Write a reply first." }, { status: 400 });
  }
  const t = addMessage(id, "SUPPORT", text);
  if (!t) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  return NextResponse.json({ ticket: t });
}
