import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createRemoteJWKSet, jwtVerify } from "jose";

export const REQUIRED_SUPABASE_TABLES = [
  "plans",
  "app_users",
  "ticker_configs",
  "system_settings",
  "gex_snapshots",
  "alert_rules",
  "audit_logs",
] as const;

export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
  secretKey: string;
  jwksUrl: string;
}

export interface SupabaseJwtClaims {
  sub: string;
  email?: string;
  userMetadata?: Record<string, unknown>;
  exp?: number;
}

export interface SupabaseHealthStatus {
  configured: boolean;
  url: string;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  jwksUrl: string;
  authConnected: boolean;
  authUsersCount: number | null;
  authError: string | null;
  tablesReady: boolean;
  presentTables: string[];
  missingTables: string[];
  storageBackend: "SUPABASE_POSTGRES" | "LOCAL_JSON_FALLBACK";
  authBackend: "SUPABASE_AUTH_JWKS" | "LOCAL_HMAC";
  checkedAt: string;
}

function makeTimedFetch(timeoutMs: number): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (init?.signal) {
      if (init.signal.aborted) controller.abort();
      else init.signal.addEventListener("abort", () => controller.abort(), { once: true });
    }
    try {
      return await fetch(input, {
        ...init,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };
}

export function isSupabaseNetworkError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === "object" && err && "message" in err
      ? String((err as { message?: unknown }).message || "")
      : String(err || "");
  const lower = msg.toLowerCase();
  return (
    lower.includes("timeout") ||
    lower.includes("aborted") ||
    lower.includes("fetch failed") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("network")
  );
}

export function getSupabaseConfig(): SupabaseEnvConfig {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const secretKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();

  const jwksUrl = (
    process.env.SUPABASE_JWKS_URL ||
    (url ? `${url}/auth/v1/.well-known/jwks.json` : "")
  ).trim();

  return { url, publishableKey, secretKey, jwksUrl };
}

export function isSupabaseConfigured(): boolean {
  const { url, secretKey } = getSupabaseConfig();
  return Boolean(url && secretKey);
}

export function isSupabaseAuthConfigured(): boolean {
  const { url, publishableKey, secretKey } = getSupabaseConfig();
  return Boolean(url && publishableKey && secretKey);
}

const g = globalThis as unknown as {
  __gexzoraSbAdmin?: { key: string; client: SupabaseClient };
  __gexzoraSbJwks?: {
    url: string;
    fn: ReturnType<typeof createRemoteJWKSet>;
  };
  __gexzoraSbTableProbe?: { expiresAt: number; ready: boolean };
  __gexzoraSbInFlightProbe?: Promise<boolean> | null;
};

export function getSupabaseAdmin(): SupabaseClient | null {
  const { url, secretKey } = getSupabaseConfig();
  if (!url || !secretKey) return null;
  const cacheKey = `${url}::${secretKey}`;
  if (!g.__gexzoraSbAdmin || g.__gexzoraSbAdmin.key !== cacheKey) {
    g.__gexzoraSbAdmin = {
      key: cacheKey,
      client: createClient(url, secretKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: makeTimedFetch(8000) },
      }),
    };
  }
  return g.__gexzoraSbAdmin.client;
}

export function createSupabasePublicClient(): SupabaseClient | null {
  const { url, publishableKey } = getSupabaseConfig();
  if (!url || !publishableKey) return null;
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: makeTimedFetch(8000) },
  });
}

export async function verifySupabaseJwt(
  token?: string | null
): Promise<SupabaseJwtClaims | null> {
  if (!token) return null;
  const { url, jwksUrl } = getSupabaseConfig();
  if (!url || !jwksUrl) return null;

  try {
    if (!g.__gexzoraSbJwks || g.__gexzoraSbJwks.url !== jwksUrl) {
      g.__gexzoraSbJwks = {
        url: jwksUrl,
        fn: createRemoteJWKSet(new URL(jwksUrl), {
          timeoutDuration: 8000,
          cooldownDuration: 30_000,
          cacheMaxAge: 600_000,
        }),
      };
    }

    const { payload } = await jwtVerify(token, g.__gexzoraSbJwks.fn, {
      issuer: `${url}/auth/v1`,
      audience: "authenticated",
    });

    if (!payload.sub) return null;
    return {
      sub: String(payload.sub),
      email: typeof payload.email === "string" ? payload.email : undefined,
      userMetadata:
        payload.user_metadata && typeof payload.user_metadata === "object"
          ? (payload.user_metadata as Record<string, unknown>)
          : undefined,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}

export function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  const msg = String(e.message || "").toLowerCase();
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

export function invalidateSupabaseTableProbe() {
  g.__gexzoraSbTableProbe = undefined;
}

export async function areSupabaseTablesReady(
  forceRefresh = false
): Promise<boolean> {
  const sb = getSupabaseAdmin();
  if (!sb) return false;

  const now = Date.now();
  if (
    !forceRefresh &&
    g.__gexzoraSbTableProbe &&
    g.__gexzoraSbTableProbe.expiresAt > now
  ) {
    return g.__gexzoraSbTableProbe.ready;
  }

  if (g.__gexzoraSbInFlightProbe) {
    return g.__gexzoraSbInFlightProbe;
  }

  g.__gexzoraSbInFlightProbe = (async () => {
    try {
      // Single fast check first before probing all tables
      const probe = await sb.from("system_settings").select("key").limit(1);
      if (probe.error || (probe.status && probe.status >= 400)) {
        g.__gexzoraSbTableProbe = {
          expiresAt: Date.now() + 60_000,
          ready: false,
        };
        return false;
      }

      const checks = await Promise.all(
        REQUIRED_SUPABASE_TABLES.map((tbl) =>
          sb.from(tbl).select("*").limit(1)
        )
      );
      const ready = checks.every(
        (res) => !res.error && (!res.status || res.status < 400)
      );
      g.__gexzoraSbTableProbe = {
        expiresAt: Date.now() + 60_000,
        ready,
      };
      return ready;
    } catch {
      g.__gexzoraSbTableProbe = {
        expiresAt: Date.now() + 60_000,
        ready: false,
      };
      return false;
    } finally {
      g.__gexzoraSbInFlightProbe = null;
    }
  })();

  return g.__gexzoraSbInFlightProbe;
}

export async function getSupabaseStatus(
  forceRefresh = false
): Promise<SupabaseHealthStatus> {
  const cfg = getSupabaseConfig();
  const configured = isSupabaseConfigured();
  const sb = getSupabaseAdmin();

  let authConnected = false;
  let authUsersCount: number | null = null;
  let authError: string | null = null;
  const presentTables: string[] = [];
  const missingTables: string[] = [];

  if (sb) {
    try {
      const { data, error } = await sb.auth.admin.listUsers({
        page: 1,
        perPage: 100,
      });
      if (error) {
        authError = error.message;
      } else {
        authConnected = true;
        authUsersCount = data.users.length;
      }
    } catch (err) {
      authError = err instanceof Error ? err.message : "Auth check failed";
    }

    try {
      const tableResults = await Promise.all(
        REQUIRED_SUPABASE_TABLES.map(async (tbl) => {
          const res = await sb.from(tbl).select("*").limit(1);
          const ok = !res.error && (!res.status || res.status < 400);
          return { tbl, ok };
        })
      );

      for (const r of tableResults) {
        if (r.ok) presentTables.push(r.tbl);
        else missingTables.push(r.tbl);
      }
    } catch {
      missingTables.push(...REQUIRED_SUPABASE_TABLES);
    }

    const ready = missingTables.length === 0 && presentTables.length > 0;
    g.__gexzoraSbTableProbe = {
      expiresAt: Date.now() + 60_000,
      ready,
    };
  } else {
    missingTables.push(...REQUIRED_SUPABASE_TABLES);
  }

  const tablesReady =
    configured && missingTables.length === 0 && presentTables.length > 0;

  if (forceRefresh && tablesReady) {
    g.__gexzoraSbTableProbe = { expiresAt: Date.now() + 60_000, ready: true };
  }

  return {
    configured,
    url: cfg.url,
    hasPublishableKey: Boolean(cfg.publishableKey),
    hasSecretKey: Boolean(cfg.secretKey),
    jwksUrl: cfg.jwksUrl,
    authConnected,
    authUsersCount,
    authError,
    tablesReady,
    presentTables,
    missingTables,
    storageBackend: tablesReady ? "SUPABASE_POSTGRES" : "LOCAL_JSON_FALLBACK",
    authBackend:
      authConnected && isSupabaseAuthConfigured()
        ? "SUPABASE_AUTH_JWKS"
        : "LOCAL_HMAC",
    checkedAt: new Date().toISOString(),
  };
}
