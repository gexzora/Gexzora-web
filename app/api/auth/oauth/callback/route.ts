import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ensureUserAuthSeeds,
  SESSION_COOKIE_NAME,
  signSessionToken,
  SUPABASE_ACCESS_COOKIE,
} from "@/lib/auth";
import {
  appendAuditLog,
  getAdminConfig,
  upsertManagedUser,
} from "@/lib/config-store";
import { getSupabaseConfig, isSupabaseAuthConfigured } from "@/lib/supabase";
import type { ManagedUser } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VERIFIER_COOKIE = "gexzora_oauth_pkce";

// Step 2: provider -> Supabase -> here with ?code=. Exchange it and start our session.
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (code: string) => {
    const res = NextResponse.redirect(`${origin}/login?error=${code}`);
    res.cookies.delete(VERIFIER_COOKIE);
    return res;
  };

  if (req.nextUrl.searchParams.get("error")) return fail("oauth_denied");
  const code = req.nextUrl.searchParams.get("code");
  const verifier = req.cookies.get(VERIFIER_COOKIE)?.value;
  if (!code || !verifier || !isSupabaseAuthConfigured()) return fail("oauth_failed");

  const next = req.nextUrl.searchParams.get("next") || "/classic";
  const safeNext = /^\/(?!\/)/.test(next) ? next : "/classic";

  try {
    const { url, publishableKey } = getSupabaseConfig();
    const r = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: publishableKey },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return fail("oauth_failed");
    const tok = (await r.json()) as {
      access_token?: string;
      user?: { id?: string; email?: string; user_metadata?: Record<string, unknown> };
    };
    const sbUser = tok.user;
    const email = String(sbUser?.email || "").trim().toLowerCase();
    if (!tok.access_token || !sbUser?.id || !email) return fail("oauth_failed");

    const users = await ensureUserAuthSeeds();
    let user: ManagedUser | undefined = users.find(
      (u) => u.authUserId === sbUser.id || u.email.toLowerCase() === email
    );
    const md = sbUser.user_metadata || {};
    const displayName =
      (typeof md.full_name === "string" && md.full_name) ||
      (typeof md.name === "string" && md.name) ||
      email.split("@")[0];

    if (!user) {
      user = {
        id: `usr_${sbUser.id.slice(0, 8)}`,
        authUserId: sbUser.id,
        email,
        name: displayName,
        role: "USER",
        planId: "free",
        status: "ACTIVE",
        activeSessions: 0,
        sessionIds: [],
        lastActiveAt: new Date().toISOString(),
      };
    }
    if (user.status === "SUSPENDED") return fail("oauth_suspended");

    const cfg = await getAdminConfig();
    const plan = cfg.plans.find((p) => p.id === user!.planId) || cfg.plans[0];
    const maxSessions = Math.max(1, plan?.maxConcurrentSessions ?? 1);
    const sid = crypto.randomBytes(12).toString("hex");
    const sids = [...(user.sessionIds || []).slice(-(maxSessions - 1)), sid];

    const updated: ManagedUser = {
      ...user,
      authUserId: sbUser.id,
      sessionIds: sids,
      activeSessions: sids.length,
      lastActiveAt: new Date().toISOString(),
    };
    await upsertManagedUser(updated);
    await appendAuditLog("AUTH", "OAUTH_LOGIN", `${updated.email} signed in with Google (${updated.planId})`);

    const res = NextResponse.redirect(`${origin}${safeNext}`);
    res.cookies.delete(VERIFIER_COOKIE);
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(updated.id, sid), {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14,
      secure: process.env.NODE_ENV === "production",
    });
    res.cookies.set(SUPABASE_ACCESS_COOKIE, tok.access_token, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch {
    return fail("oauth_failed");
  }
}
