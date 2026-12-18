import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addMessage, getTicketForUser, publicTicket } from "@/lib/tickets-store";
import { cleanText } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const { user, sessionValid } = await getSessionUser();
  if (!user || !sessionValid) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const t = getTicketForUser(id, user.id);
  if (!t) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  return NextResponse.json({ ticket: publicTicket(t) });
}

// Customer reply
export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const { user, sessionValid } = await getSessionUser();
  if (!user || !sessionValid) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const text = cleanText(body.text, 2000).trim();
  if (text.length < 2) {
    return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  }
  const existing = getTicketForUser(id, user.id);
  if (!existing) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  if (existing.status === "CLOSED") {
    return NextResponse.json(
      { error: "This ticket is closed. Please raise a new one." },
      { status: 409 }
    );
  }
  if (existing.messages.length >= 100) {
    return NextResponse.json({ error: "This ticket has too many messages." }, { status: 429 });
  }
  const t = addMessage(id, "CUSTOMER", text, { userId: user.id });
  if (!t) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  return NextResponse.json({ ticket: publicTicket(t) });
}
