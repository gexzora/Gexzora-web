import { NextRequest, NextResponse } from "next/server";
import {
  hashPassword,
  provisionSupabaseAuthUser,
  sanitizeUser,
} from "@/lib/auth";
import {
  appendAuditLog,
  getManagedUsers,
  saveManagedUsers,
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
  const name = String(body.name || "").trim() || email.split("@")[0] || "New Trader";
  const planId = String(body.planId || "core");
  const role: "USER" | "ADMIN" = body.role === "ADMIN" ? "ADMIN" : "USER";
  const password = String(body.password || "").trim() || "password123";

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const existing = await getManagedUsers();
  if (existing.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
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
    role,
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
    `Created ${newUser.email} (${newUser.planId}, ${newUser.role})${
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
  const { id, planId, status, role, kickSessions, newPassword } = body;
  const users = await getManagedUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const updated: ManagedUser = {
    ...target,
    planId: planId ?? target.planId,
    status: status ?? target.status,
    role: role === "ADMIN" || role === "USER" ? role : target.role,
    activeSessions: kickSessions ? 0 : target.activeSessions,
    sessionIds: kickSessions ? [] : target.sessionIds,
    passwordHash:
      typeof newPassword === "string" && newPassword.trim().length >= 6
        ? hashPassword(newPassword.trim())
        : target.passwordHash,
  };

  await upsertManagedUser(updated);
  await appendAuditLog(
    "ADMIN",
    "UPDATE_USER",
    `Modified user ${target.email}${kickSessions ? " (kicked sessions)" : ""}${
      newPassword ? " (password reset)" : ""
    }`
  );
  const next = await getManagedUsers();
  return NextResponse.json({ users: next.map(sanitizeUser) });
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }
  const users = await getManagedUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  const remaining = users.filter((u) => u.id !== id);
  await saveManagedUsers(remaining);
  await appendAuditLog("ADMIN", "DELETE_USER", `Deleted user ${target.email}`);
  return NextResponse.json({ users: remaining.map(sanitizeUser) });
}
