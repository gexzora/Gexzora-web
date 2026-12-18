import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, isSupabaseAuthConfigured } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROVIDERS = new Set(["google"]);
const OAUTH_VERIFIER_COOKIE = "gexzora_oauth_pkce";

// Step 1: send the browser to Supabase, which sends it to the provider (PKCE flow).
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const origin = req.nextUrl.origin;
  const fail = (code: string) =>
    NextResponse.redirect(`${origin}/login?error=${code}`);

  if (!PROVIDERS.has(provider)) return fail("oauth_provider");
  if (!isSupabaseAuthConfigured()) return fail("oauth_not_configured");

  const { url } = getSupabaseConfig();
  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

  const next = req.nextUrl.searchParams.get("next") || "/classic";
  const safeNext = /^\/(?!\/)/.test(next) ? next : "/classic";

  const redirectTo = `${origin}/api/auth/oauth/callback?next=${encodeURIComponent(safeNext)}`;
  const target =
    `${url}/auth/v1/authorize?provider=${provider}` +
    `&redirect_to=${encodeURIComponent(redirectTo)}` +
    `&code_challenge=${challenge}&code_challenge_method=s256`;

  const res = NextResponse.redirect(target);
  res.cookies.set(OAUTH_VERIFIER_COOKIE, verifier, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
