import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  TICKET_TYPES,
  applyTriage,
  countRecentTickets,
  createTicket,
  listTicketsForUser,
  publicTicket,
  type TicketType,
} from "@/lib/tickets-store";
import { rulePriority, triageTicket } from "@/lib/ticket-ai";
import { cleanText } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PER_HOUR = 5;

export async function GET() {
  const { user, sessionValid } = await getSessionUser();
  if (!user || !sessionValid) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  return NextResponse.json({
    tickets: listTicketsForUser(user.id).map(publicTicket),
  });
}

export async function POST(req: NextRequest) {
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

  const type = TICKET_TYPES.find((t) => t === body.type) as TicketType | undefined;
  const subject = cleanText(body.subject, 150).trim();
  const description = cleanText(body.description, 2000).trim();
  const page = cleanText(body.page, 120).trim() || undefined;

  if (!type) return NextResponse.json({ error: "Choose a ticket type." }, { status: 400 });
  if (subject.length < 3) {
    return NextResponse.json({ error: "Add a short subject." }, { status: 400 });
  }
  if (description.length < 10) {
    return NextResponse.json(
      { error: "Describe the problem in at least a sentence." },
      { status: 400 }
    );
  }
  if (countRecentTickets(user.id, 3600_000) >= MAX_PER_HOUR) {
    return NextResponse.json(
      { error: "You have raised several tickets recently. Please wait a while or reply on an existing ticket." },
      { status: 429 }
    );
  }

  const ticket = createTicket({
    userId: user.id,
    email: user.email,
    name: user.name,
    type,
    subject,
    description,
    page,
    priority: rulePriority(type, `${subject} ${description}`),
    priorityBy: "RULES",
  });

  // AI triage runs in the background so the customer is not kept waiting.
  void triageTicket({ type, subject, description })
    .then((r) => applyTriage(ticket.id, r.priority, r.summary, r.source))
    .catch(() => {});

  return NextResponse.json({ ticket: publicTicket(ticket) });
}
