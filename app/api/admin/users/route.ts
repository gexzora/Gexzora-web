import { NextRequest, NextResponse } from "next/server";
import {
  hashPassword,
  provisionSupabaseAuthUser,
  sanitizeUser,
} from "@/lib/auth";
import {
  appendAuditLog,
  getManagedUsers,
  upsertManagedUser,
} from "@/lib/config-store";
import type { ManagedUser } from "@/lib/types";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_SECRET || "admin123";
  return (req.headers.get("x-admin-secret") || "") === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const users = await getManagedUsers();
  return NextResponse.json({ users: users.map(sanitizeUser) });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "New Trader").trim();
  const planId = String(body.planId || "core");
  const password = String(body.password || "password123");

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const authUserId = await provisionSupabaseAuthUser(
    email,
    password,
    name,
    planId
  );

  const newUser: ManagedUser = {
    id: `usr_${Date.now().toString(36)}`,
    authUserId,
    email,
    name,
    role: "USER",
    planId,
    status: "ACTIVE",
    activeSessions: 0,
    sessionIds: [],
    passwordHash: hashPassword(password),
    lastActiveAt: new Date().toISOString(),
  };

  await upsertManagedUser(newUser);
  await appendAuditLog(
    "ADMIN",
    "CREATE_USER",
    `Created ${newUser.email} (${newUser.planId})${
      authUserId ? " + Supabase Auth" : ""
    }`
  );
  const users = await getManagedUsers();
  return NextResponse.json({ users: users.map(sanitizeUser) });
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { id, planId, status, kickSessions } = body;
  const users = await getManagedUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const updated: ManagedUser = {
    ...target,
    planId: planId ?? target.planId,
    status: status ?? target.status,
    activeSessions: kickSessions ? 0 : target.activeSessions,
    sessionIds: kickSessions ? [] : target.sessionIds,
  };

  await upsertManagedUser(updated);
  await appendAuditLog(
    "ADMIN",
    "UPDATE_USER",
    `Modified user ${id}${kickSessions ? " (kicked sessions)" : ""}`
  );
  const next = await getManagedUsers();
  return NextResponse.json({ users: next.map(sanitizeUser) });
}
