import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";

export type TicketType = "QUESTION" | "BUG" | "INCIDENT" | "BILLING";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export const TICKET_TYPES: TicketType[] = ["QUESTION", "BUG", "INCIDENT", "BILLING"];
export const TICKET_STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"];
export const TICKET_PRIORITIES: TicketPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export interface TicketMessage {
  id: string;
  from: "CUSTOMER" | "SUPPORT";
  text: string;
  at: string;
}

export interface Ticket {
  id: string;
  userId: string;
  email: string;
  name: string;
  type: TicketType;
  subject: string;
  description: string;
  page?: string;
  status: TicketStatus;
  priority: TicketPriority;
  /** who set the current priority */
  priorityBy: "AI" | "RULES" | "ADMIN";
  aiSummary?: string;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

const FILE = path.join(process.cwd(), "data", "tickets.json");

function ensureDir() {
  const dir = path.dirname(FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readAll(): Ticket[] {
  try {
    ensureDir();
    if (!fs.existsSync(FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf-8"));
    return Array.isArray(parsed) ? (parsed as Ticket[]) : [];
  } catch {
    return [];
  }
}

function writeAll(tickets: Ticket[]) {
  ensureDir();
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(tickets, null, 2), "utf-8");
  fs.renameSync(tmp, FILE);
}

function newId(existing: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const id = "GX-" + randomBytes(3).toString("hex").toUpperCase();
    if (!existing.has(id)) return id;
  }
  return "GX-" + Date.now().toString(36).toUpperCase();
}

function msgId() {
  return randomBytes(4).toString("hex");
}

export function listTicketsForUser(userId: string): Ticket[] {
  return readAll()
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getTicketForUser(id: string, userId: string): Ticket | null {
  return readAll().find((t) => t.id === id && t.userId === userId) || null;
}

export function countRecentTickets(userId: string, withinMs: number): number {
  const since = Date.now() - withinMs;
  return readAll().filter(
    (t) => t.userId === userId && new Date(t.createdAt).getTime() >= since
  ).length;
}

export function createTicket(input: {
  userId: string;
  email: string;
  name: string;
  type: TicketType;
  subject: string;
  description: string;
  page?: string;
  priority: TicketPriority;
  priorityBy: Ticket["priorityBy"];
  aiSummary?: string;
}): Ticket {
  const all = readAll();
  const now = new Date().toISOString();
  const ticket: Ticket = {
    id: newId(new Set(all.map((t) => t.id))),
    userId: input.userId,
    email: input.email,
    name: input.name,
    type: input.type,
    subject: input.subject,
    description: input.description,
    page: input.page,
    status: "OPEN",
    priority: input.priority,
    priorityBy: input.priorityBy,
    aiSummary: input.aiSummary,
    messages: [{ id: msgId(), from: "CUSTOMER", text: input.description, at: now }],
    createdAt: now,
    updatedAt: now,
  };
  all.push(ticket);
  writeAll(all);
  return ticket;
}

export function addMessage(
  id: string,
  from: TicketMessage["from"],
  text: string,
  opts: { userId?: string } = {}
): Ticket | null {
  const all = readAll();
  const t = all.find((x) => x.id === id && (!opts.userId || x.userId === opts.userId));
  if (!t) return null;
  const now = new Date().toISOString();
  t.messages.push({ id: msgId(), from, text, at: now });
  t.updatedAt = now;
  if (from === "CUSTOMER" && (t.status === "RESOLVED" || t.status === "WAITING")) {
    t.status = "OPEN"; // customer replied: back to the inbox
  }
  if (from === "SUPPORT" && t.status === "OPEN") t.status = "WAITING";
  writeAll(all);
  return t;
}

export function listAllTickets(): Ticket[] {
  return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getTicketAdmin(id: string): Ticket | null {
  return readAll().find((t) => t.id === id) || null;
}

export function updateTicketAdmin(
  id: string,
  patch: { status?: TicketStatus; priority?: TicketPriority }
): Ticket | null {
  const all = readAll();
  const t = all.find((x) => x.id === id);
  if (!t) return null;
  if (patch.status) t.status = patch.status;
  if (patch.priority) {
    t.priority = patch.priority;
    t.priorityBy = "ADMIN";
  }
  t.updatedAt = new Date().toISOString();
  writeAll(all);
  return t;
}

/** Customer-safe view (no internal fields beyond what the customer should see). */
export function publicTicket(t: Ticket) {
  const { userId: _u, ...rest } = t;
  void _u;
  return rest;
}

/** Background AI triage result. Never overrides a priority an admin already set. */
export function applyTriage(
  id: string,
  priority: TicketPriority,
  summary: string,
  by: "AI" | "RULES"
): void {
  const all = readAll();
  const t = all.find((x) => x.id === id);
  if (!t || t.priorityBy === "ADMIN") return;
  t.priority = priority;
  t.priorityBy = by;
  if (summary) t.aiSummary = summary;
  writeAll(all);
}
