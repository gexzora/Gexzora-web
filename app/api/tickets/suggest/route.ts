import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { TICKET_TYPES, type TicketType } from "@/lib/tickets-store";
import { suggestAnswer } from "@/lib/ticket-ai";
import { checkLimits, cleanText } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOLDOWN_MS = 15_000;
const lastByUser = new Map<string, number>();

// "Check for an instant answer" before a ticket is submitted
export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  const { user, sessionValid } = await getSessionUser();
  if (!user || !sessionValid) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const type = (TICKET_TYPES.find((t) => t === body.type) || "QUESTION") as TicketType;
  const subject = cleanText(body.subject, 150).trim();
  const description = cleanText(body.description, 1200).trim();
  if (description.length < 15) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const wait = Math.ceil(((lastByUser.get(user.id) || 0) + COOLDOWN_MS - Date.now()) / 1000);
  if (wait > 0) {
    return NextResponse.json(
      { error: "cooldown", message: `Please wait ${wait}s before checking again.` },
      { status: 429 }
    );
  }
  const fwd = req.headers.get("x-forwarded-for");
  const ip = (fwd ? fwd.split(",")[0].trim() : "") || req.headers.get("x-real-ip") || "local";
  const limited = checkLimits(ip);
  if (limited) return NextResponse.json({ error: "rate_limited", message: limited }, { status: 429 });
  lastByUser.set(user.id, Date.now());

  const answer = await suggestAnswer({ type, subject, description });
  return NextResponse.json({ answer });
}
