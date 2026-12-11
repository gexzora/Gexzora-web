import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ensureUserAuthSeeds,
  hashPassword,
  registerWithSupabaseAuth,
  sanitizeUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
  SUPABASE_ACCESS_COOKIE,
} from "@/lib/auth";
import {
  appendAuditLog,
  getAdminConfig,
  upsertManagedUser,
} from "@/lib/config-store";
import { isSupabaseAuthConfigured } from "@/lib/supabase";
import type { ManagedUser } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim() || email.split("@")[0];
    const password = String(body.password || "");

    if (!email || password.length < 6) {
      return NextResponse.json(
        { error: "Valid email and password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    const users = await ensureUserAuthSeeds();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    let authUserId: string | undefined;
    let sbAccessToken: string | undefined;

    if (isSupabaseAuthConfigured()) {
      const sbReg = await registerWithSupabaseAuth(email, password, name, "free");
      if (!sbReg.ok) {
        return NextResponse.json(
          { error: sbReg.error || "Registration failed" },
          { status: sbReg.status || 400 }
        );
      }
      authUserId = sbReg.authUserId;
      sbAccessToken = sbReg.accessToken;
    }

    const sid = crypto.randomBytes(12).toString("hex");
    const newUser: ManagedUser = {
      id: `usr_${Date.now().toString(36)}`,
      authUserId,
      email,
      name,
      role: "USER",
      planId: "free",
      status: "ACTIVE",
      activeSessions: 1,
      sessionIds: [sid],
      passwordHash: hashPassword(password),
      lastActiveAt: new Date().toISOString(),
    };

    await upsertManagedUser(newUser);
    await appendAuditLog(
      "AUTH",
      authUserId ? "SUPABASE_REGISTER" : "USER_REGISTER",
      `New account registered: ${email}`
    );

    const cfg = await getAdminConfig();
    const plan = cfg.plans.find((p) => p.id === "free") || cfg.plans[0];

    const res = NextResponse.json({
      user: sanitizeUser(newUser),
      plan,
      authProvider: sbAccessToken ? "SUPABASE_JWKS" : "LOCAL_HMAC",
    });

    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(newUser.id, sid), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    if (sbAccessToken) {
      res.cookies.set(SUPABASE_ACCESS_COOKIE, sbAccessToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60,
      });
    }

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
