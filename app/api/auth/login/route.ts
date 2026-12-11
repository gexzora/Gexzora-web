import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ensureUserAuthSeeds,
  sanitizeUser,
  SESSION_COOKIE_NAME,
  signInWithSupabaseAuth,
  signSessionToken,
  SUPABASE_ACCESS_COOKIE,
  verifyPassword,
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
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const users = await ensureUserAuthSeeds();
    let user = users.find((u) => u.email.toLowerCase() === email);

    if (user && user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Your account has been suspended." },
        { status: 403 }
      );
    }

    let sbAccessToken: string | undefined;
    let authUserId: string | undefined = user?.authUserId;

    if (isSupabaseAuthConfigured()) {
      const sbRes = await signInWithSupabaseAuth(email, password, user);
      if (!sbRes.ok) {
        return NextResponse.json(
          { error: sbRes.error || "Invalid email or password." },
          { status: 401 }
        );
      }
      sbAccessToken = sbRes.accessToken;
      authUserId = sbRes.authUserId;

      if (!user) {
        user = {
          id: `usr_${(authUserId || Date.now().toString(36)).slice(0, 8)}`,
          authUserId,
          email,
          name: email.split("@")[0],
          role: "USER",
          planId: "free",
          status: "ACTIVE",
          activeSessions: 0,
          sessionIds: [],
          lastActiveAt: new Date().toISOString(),
        };
      }
    } else {
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
    }

    const cfg = await getAdminConfig();
    const plan = cfg.plans.find((p) => p.id === user.planId) || cfg.plans[0];
    const maxSessions = Math.max(1, plan?.maxConcurrentSessions ?? 1);

    const newSid = crypto.randomBytes(12).toString("hex");
    const existingSids = user.sessionIds || [];
    const updatedSids = [...existingSids.slice(-(maxSessions - 1)), newSid];

    const updatedUser: ManagedUser = {
      ...user,
      authUserId: authUserId || user.authUserId,
      sessionIds: updatedSids,
      activeSessions: updatedSids.length,
      lastActiveAt: new Date().toISOString(),
    };

    await upsertManagedUser(updatedUser);
    await appendAuditLog(
      "AUTH",
      sbAccessToken ? "SUPABASE_LOGIN" : "USER_LOGIN",
      `${updatedUser.email} signed in (${updatedUser.planId})`
    );

    const token = signSessionToken(updatedUser.id, newSid);
    const res = NextResponse.json({
      user: sanitizeUser(updatedUser),
      plan,
      authProvider: sbAccessToken ? "SUPABASE_JWKS" : "LOCAL_HMAC",
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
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
        maxAge: 60 * 60, // 1 hour matching Supabase JWT exp
      });
    }

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
