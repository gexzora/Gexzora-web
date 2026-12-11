import crypto from "crypto";
import { cookies } from "next/headers";
import {
  getAdminConfig,
  getManagedUsers,
  saveManagedUsers,
  upsertManagedUser,
} from "./config-store";
import {
  createSupabasePublicClient,
  getSupabaseAdmin,
  isSupabaseAuthConfigured,
  isSupabaseNetworkError,
  verifySupabaseJwt,
} from "./supabase";
import type { ManagedUser, PlanConfig } from "./types";

export const SESSION_COOKIE_NAME = "gexzora_session";
export const SUPABASE_ACCESS_COOKIE = "gexzora_sb_access";

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.ADMIN_SECRET ||
    "gexzora_dev_auth_secret_key"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, key] = storedHash.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface SessionPayload {
  uid: string;
  sid: string;
  exp: number;
}

export function signSessionToken(uid: string, sid: string): string {
  const payload: SessionPayload = {
    uid,
    sid,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token?: string | null
): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!parsed.uid || !parsed.sid || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function ensureUserAuthSeeds(): Promise<ManagedUser[]> {
  const users = await getManagedUsers();
  let changed = false;
  let defaultPassHash: string | null = null;

  const updated = users.map((u) => {
    if (!u.passwordHash) {
      changed = true;
      if (!defaultPassHash) defaultPassHash = hashPassword("password123");
      return {
        ...u,
        passwordHash: defaultPassHash,
        role: u.role || ("USER" as const),
        sessionIds: u.sessionIds || [],
      };
    }
    return u;
  });

  if (changed) await saveManagedUsers(updated);
  return updated;
}

export async function signInWithSupabaseAuth(
  email: string,
  password: string,
  localUser?: ManagedUser
): Promise<{
  ok: boolean;
  authUserId?: string;
  accessToken?: string;
  offlineFallback?: boolean;
  error?: string;
}> {
  if (!isSupabaseAuthConfigured()) {
    return { ok: false, error: "Supabase Auth is not configured" };
  }

  const sbPublic = createSupabasePublicClient();
  const sbAdmin = getSupabaseAdmin();
  if (!sbPublic || !sbAdmin) {
    return { ok: false, error: "Supabase clients unavailable" };
  }

  try {
    const firstAttempt = await sbPublic.auth.signInWithPassword({
      email,
      password,
    });

    if (
      !firstAttempt.error &&
      firstAttempt.data.session &&
      firstAttempt.data.user
    ) {
      return {
        ok: true,
        authUserId: firstAttempt.data.user.id,
        accessToken: firstAttempt.data.session.access_token,
      };
    }

    if (firstAttempt.error && isSupabaseNetworkError(firstAttempt.error)) {
      if (
        localUser &&
        localUser.passwordHash &&
        verifyPassword(password, localUser.passwordHash)
      ) {
        return { ok: true, offlineFallback: true, authUserId: localUser.authUserId };
      }
      return {
        ok: false,
        error: "Auth server temporarily unreachable. Verify credentials or try again.",
      };
    }

    // Lazy-migrate verified pre-seeded accounts into Supabase Auth on first login
    if (
      localUser &&
      localUser.passwordHash &&
      verifyPassword(password, localUser.passwordHash)
    ) {
      const created = await sbAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name: localUser.name,
          planId: localUser.planId,
          appUserId: localUser.id,
        },
      });

      if (!created.error && created.data.user) {
        const retry = await sbPublic.auth.signInWithPassword({
          email,
          password,
        });
        if (!retry.error && retry.data.session && retry.data.user) {
          return {
            ok: true,
            authUserId: retry.data.user.id,
            accessToken: retry.data.session.access_token,
          };
        }
      }
    }

    return {
      ok: false,
      error: "Invalid email or password.",
    };
  } catch (err) {
    if (
      isSupabaseNetworkError(err) &&
      localUser &&
      localUser.passwordHash &&
      verifyPassword(password, localUser.passwordHash)
    ) {
      return { ok: true, offlineFallback: true, authUserId: localUser.authUserId };
    }
    return { ok: false, error: "Invalid email or password." };
  }
}

export async function registerWithSupabaseAuth(
  email: string,
  password: string,
  name: string,
  planId = "free"
): Promise<{
  ok: boolean;
  status?: number;
  authUserId?: string;
  accessToken?: string;
  offlineFallback?: boolean;
  error?: string;
}> {
  if (!isSupabaseAuthConfigured()) {
    return { ok: false, error: "Supabase Auth not configured" };
  }
  const sbAdmin = getSupabaseAdmin();
  const sbPublic = createSupabasePublicClient();
  if (!sbAdmin || !sbPublic) {
    return { ok: false, error: "Supabase clients unavailable" };
  }

  try {
    const created = await sbAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, planId },
    });

    if (created.error || !created.data.user) {
      if (created.error && isSupabaseNetworkError(created.error)) {
        return { ok: true, offlineFallback: true };
      }
      const msg = created.error?.message || "Could not register account";
      const isDuplicate =
        msg.toLowerCase().includes("already") ||
        msg.toLowerCase().includes("exists");
      return {
        ok: false,
        status: isDuplicate ? 409 : 400,
        error: isDuplicate
          ? "An account with this email already exists."
          : msg,
      };
    }

    const signedIn = await sbPublic.auth.signInWithPassword({
      email,
      password,
    });
    return {
      ok: true,
      authUserId: created.data.user.id,
      accessToken: signedIn.data.session?.access_token,
    };
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      return { ok: true, offlineFallback: true };
    }
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : "Registration failed",
    };
  }
}

export async function provisionSupabaseAuthUser(
  email: string,
  password: string,
  name: string,
  planId: string
): Promise<string | undefined> {
  if (!isSupabaseAuthConfigured()) return undefined;
  const sbAdmin = getSupabaseAdmin();
  if (!sbAdmin) return undefined;
  try {
    const res = await sbAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, planId },
    });
    return res.data?.user?.id;
  } catch {
    return undefined;
  }
}

export async function getSessionUser(): Promise<{
  user: ManagedUser | null;
  plan: PlanConfig;
  sessionValid: boolean;
  sessionError?: string;
  authProvider: "SUPABASE_JWKS" | "LOCAL_HMAC" | "GUEST";
}> {
  const cfg = await getAdminConfig();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const sbToken = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;

  const guestPlan =
    cfg.plans.find((p) => p.id === (cfg.guestPlanId || "pro")) ||
    cfg.plans[cfg.plans.length - 1];

  const [sbClaims, localParsed] = await Promise.all([
    sbToken ? verifySupabaseJwt(sbToken) : Promise.resolve(null),
    Promise.resolve(verifySessionToken(rawToken)),
  ]);

  const guestPlanCookie = cookieStore.get("gexzora_guest_plan")?.value;
  const effectiveGuestPlan =
    (guestPlanCookie && cfg.plans.find((p) => p.id === guestPlanCookie)) ||
    guestPlan;

  if (!sbClaims && !localParsed) {
    return {
      user: null,
      plan: effectiveGuestPlan,
      sessionValid: true,
      authProvider: "GUEST",
    };
  }

  const users = await ensureUserAuthSeeds();
  let user: ManagedUser | null = null;

  if (sbClaims) {
    user =
      users.find(
        (u) =>
          u.authUserId === sbClaims.sub ||
          (sbClaims.email &&
            u.email.toLowerCase() === sbClaims.email.toLowerCase())
      ) || null;

    if (!user && sbClaims.email) {
      // Auto-provision profile for direct Supabase Auth users
      user = {
        id: `usr_${sbClaims.sub.slice(0, 8)}`,
        authUserId: sbClaims.sub,
        email: sbClaims.email.toLowerCase(),
        name:
          (typeof sbClaims.userMetadata?.name === "string"
            ? sbClaims.userMetadata.name
            : "") || sbClaims.email.split("@")[0],
        role: "USER",
        planId:
          typeof sbClaims.userMetadata?.planId === "string"
            ? sbClaims.userMetadata.planId
            : "free",
        status: "ACTIVE",
        activeSessions: 1,
        sessionIds: localParsed ? [localParsed.sid] : [],
        lastActiveAt: new Date().toISOString(),
      };
      await upsertManagedUser(user);
    }
  } else if (localParsed) {
    user = users.find((u) => u.id === localParsed.uid) || null;
  }

  if (!user) {
    return {
      user: null,
      plan: guestPlan,
      sessionValid: true,
      authProvider: "GUEST",
    };
  }

  if (user.status === "SUSPENDED") {
    return {
      user,
      plan: cfg.plans[0],
      sessionValid: false,
      sessionError: "Account is currently suspended by administrator.",
      authProvider: sbClaims ? "SUPABASE_JWKS" : "LOCAL_HMAC",
    };
  }

  if (localParsed) {
    const activeIds = user.sessionIds || [];
    if (activeIds.length > 0 && !activeIds.includes(localParsed.sid)) {
      return {
        user,
        plan: cfg.plans[0],
        sessionValid: false,
        sessionError: "Session expired or revoked by concurrent device limit.",
        authProvider: sbClaims ? "SUPABASE_JWKS" : "LOCAL_HMAC",
      };
    }
  }

  const plan =
    cfg.plans.find((p) => p.id === user.planId) || cfg.plans[0] || guestPlan;
  return {
    user,
    plan,
    sessionValid: true,
    authProvider: sbClaims ? "SUPABASE_JWKS" : "LOCAL_HMAC",
  };
}

export function sanitizeUser(u: ManagedUser) {
  const { passwordHash: _ph, ...safe } = u;
  return safe;
}
