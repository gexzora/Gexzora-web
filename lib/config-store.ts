import fs from "fs";
import path from "path";
import {
  areSupabaseTablesReady,
  getSupabaseAdmin,
  invalidateSupabaseTableProbe,
  isMissingTableError,
} from "./supabase";
import type {
  AdminConfig,
  AlertRule,
  AuditLogEntry,
  HistorySnapshot,
  ManagedUser,
  PlanConfig,
  TickerConfig,
  UpstreamHealth,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "admin-config.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const LOGS_FILE = path.join(DATA_DIR, "audit-logs.json");
const ALERTS_FILE = path.join(DATA_DIR, "alerts.json");
const HISTORY_DIR = path.join(DATA_DIR, "history");

export const DEFAULT_CONFIG: AdminConfig = {
  gexbotApiKey: process.env.GEXBOT_API_KEY || "",
  gexbotBaseUrl: process.env.GEXBOT_BASE_URL || "https://api.gex.bot/v2",
  dataMode: "AUTO",
  fallbackToDemoOnError: true,
  cacheTtlSeconds: 0,
  rthPollSeconds: 1,
  ethPollSeconds: 30,
  maintenanceMode: false,
  announcementBanner: {
    enabled: true,
    text: "Running in Demo Simulation Mode — add your live feed API key in /admin to switch to live CBOE/OPRA gamma feeds.",
    severity: "info",
  },
  features: {
    classicGex: true,
    stateGex: true,
    dex: true,
    vanna: true,
    charm: true,
    maxChange: true,
    intradayFlow: true,
    futuresConversion: true,
    aiSummary: true,
    alerts: true,
    nt8Indicator: true,
    atasIndicator: true,
    orderflowSuite: true,
  },
  indicators: {
    nt8Version: "v2.4.0",
    atasVersion: "v2.1.2",
    nt8DownloadUrl: "/api/indicators/download?platform=nt8",
    atasDownloadUrl: "/api/indicators/download?platform=atas",
  },
  guestPlanId: "pro",
  tickers: [
    {
      symbol: "SPX",
      name: "S&P 500 Index",
      category: "Indices",
      enabled: true,
      featured: true,
      futuresPair: "ES_SPX",
      defaultStrikeRangePct: 2.5,
    },
    {
      symbol: "SPY",
      name: "SPDR S&P 500 ETF",
      category: "ETFs",
      enabled: true,
      featured: true,
      defaultStrikeRangePct: 3.0,
    },
    {
      symbol: "QQQ",
      name: "Invesco QQQ Trust",
      category: "ETFs",
      enabled: true,
      featured: true,
      futuresPair: "NQ_NDX",
      defaultStrikeRangePct: 3.5,
    },
    {
      symbol: "NDX",
      name: "Nasdaq 100 Index",
      category: "Indices",
      enabled: true,
      featured: true,
      futuresPair: "NQ_NDX",
      defaultStrikeRangePct: 2.5,
    },
    {
      symbol: "IWM",
      name: "Russell 2000 ETF",
      category: "ETFs",
      enabled: true,
      featured: false,
      defaultStrikeRangePct: 4.0,
    },
    {
      symbol: "NVDA",
      name: "NVIDIA Corp.",
      category: "Mag 7",
      enabled: true,
      featured: true,
      defaultStrikeRangePct: 6.0,
    },
    {
      symbol: "TSLA",
      name: "Tesla Inc.",
      category: "Mag 7",
      enabled: true,
      featured: false,
      defaultStrikeRangePct: 7.0,
    },
    {
      symbol: "AAPL",
      name: "Apple Inc.",
      category: "Mag 7",
      enabled: true,
      featured: false,
      defaultStrikeRangePct: 4.0,
    },
  ],
  plans: [
    {
      id: "free",
      name: "Free / Delayed",
      priceMonthly: 0,
      delaySeconds: 900,
      maxConcurrentSessions: 1,
      allowedMetrics: ["classicGex", "maxChange"],
      allowedTickers: ["SPY", "QQQ"],
    },
    {
      id: "core",
      name: "GEX Core",
      priceMonthly: 49,
      delaySeconds: 3,
      maxConcurrentSessions: 2,
      allowedMetrics: ["classicGex", "stateGex", "maxChange", "intradayFlow"],
      allowedTickers: ["*"],
    },
    {
      id: "pro",
      name: "Pro Greeks + Futures",
      priceMonthly: 129,
      delaySeconds: 0,
      maxConcurrentSessions: 4,
      allowedMetrics: [
        "classicGex",
        "stateGex",
        "dex",
        "vanna",
        "charm",
        "maxChange",
        "intradayFlow",
        "futuresConversion",
        "aiSummary",
        "alerts",
      ],
      allowedTickers: ["*"],
    },
  ],
  updatedAt: new Date().toISOString(),
};

const DEFAULT_USERS: ManagedUser[] = [
  {
    id: "usr_101",
    email: "alex.trader@desk.io",
    name: "Alex Mercer",
    planId: "pro",
    status: "ACTIVE",
    activeSessions: 2,
    lastActiveAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
  },
  {
    id: "usr_102",
    email: "priya.options@quant.co",
    name: "Priya Nair",
    planId: "core",
    status: "ACTIVE",
    activeSessions: 1,
    lastActiveAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
  },
  {
    id: "usr_103",
    email: "demo.viewer@gmail.com",
    name: "Jordan Lee",
    planId: "free",
    status: "ACTIVE",
    activeSessions: 1,
    lastActiveAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
  },
  {
    id: "usr_104",
    email: "scraper.bot@anon.net",
    name: "Anon Scraper",
    planId: "core",
    status: "SUSPENDED",
    activeSessions: 0,
    lastActiveAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
  },
];

const DEFAULT_LOGS: AuditLogEntry[] = [
  {
    id: "log_init",
    timestamp: new Date().toISOString(),
    actor: "SYSTEM",
    action: "BOOTSTRAP",
    details:
      "Initialized terminal configuration in AUTO mode (Demo fallback ready).",
  },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    ensureDataDir();
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

function mergeWithDefaultConfig(raw: Partial<AdminConfig>): AdminConfig {
  const cfg: AdminConfig = {
    ...DEFAULT_CONFIG,
    ...raw,
    features: {
      ...DEFAULT_CONFIG.features,
      ...(raw.features || {}),
    },
    indicators: {
      ...DEFAULT_CONFIG.indicators!,
      ...(raw.indicators || {}),
    },
    announcementBanner: {
      ...DEFAULT_CONFIG.announcementBanner,
      ...(raw.announcementBanner || {}),
    },
    tickers: raw.tickers && raw.tickers.length > 0 ? raw.tickers : DEFAULT_CONFIG.tickers,
    plans: raw.plans && raw.plans.length > 0 ? raw.plans : DEFAULT_CONFIG.plans,
  };
  if (!cfg.gexbotApiKey && process.env.GEXBOT_API_KEY) {
    cfg.gexbotApiKey = process.env.GEXBOT_API_KEY;
  }
  return cfg;
}

function readLocalAdminConfig(): AdminConfig {
  const raw = readJsonFile<AdminConfig>(CONFIG_FILE, DEFAULT_CONFIG);
  return mergeWithDefaultConfig(raw);
}

function mapDbPlanToPlan(row: Record<string, unknown>): PlanConfig {
  return {
    id: String(row.id),
    name: String(row.name),
    priceMonthly: Number(row.price_monthly ?? 0),
    delaySeconds: Number(row.delay_seconds ?? 0),
    maxConcurrentSessions: Number(row.max_concurrent_sessions ?? 1),
    allowedMetrics: Array.isArray(row.allowed_metrics)
      ? (row.allowed_metrics as string[])
      : [],
    allowedTickers: Array.isArray(row.allowed_tickers)
      ? (row.allowed_tickers as string[] | ["*"])
      : ["*"],
  };
}

function mapPlanToDb(plan: PlanConfig) {
  return {
    id: plan.id,
    name: plan.name,
    price_monthly: plan.priceMonthly,
    delay_seconds: plan.delaySeconds,
    max_concurrent_sessions: plan.maxConcurrentSessions,
    allowed_metrics: plan.allowedMetrics,
    allowed_tickers: plan.allowedTickers,
    updated_at: new Date().toISOString(),
  };
}

function mapDbTickerToTicker(row: Record<string, unknown>): TickerConfig {
  return {
    symbol: String(row.symbol),
    name: String(row.name),
    category: (row.category as TickerConfig["category"]) || "ETFs",
    enabled: Boolean(row.enabled),
    featured: Boolean(row.featured),
    futuresPair: row.futures_pair ? String(row.futures_pair) : undefined,
    defaultStrikeRangePct: Number(row.default_strike_range_pct ?? 3.0),
  };
}

function mapTickerToDb(t: TickerConfig) {
  return {
    symbol: t.symbol,
    name: t.name,
    category: t.category,
    enabled: t.enabled,
    featured: t.featured,
    futures_pair: t.futuresPair || null,
    default_strike_range_pct: t.defaultStrikeRangePct,
  };
}

function mapDbUserToUser(row: Record<string, unknown>): ManagedUser {
  return {
    id: String(row.id),
    authUserId: row.auth_user_id ? String(row.auth_user_id) : undefined,
    email: String(row.email),
    name: String(row.name),
    role: row.role === "ADMIN" ? "ADMIN" : "USER",
    planId: String(row.plan_id || "free"),
    status: row.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
    activeSessions: Number(row.active_sessions ?? 0),
    sessionIds: Array.isArray(row.session_ids)
      ? (row.session_ids as string[])
      : [],
    passwordHash: row.password_hash ? String(row.password_hash) : undefined,
    stripeCustomerId: row.stripe_customer_id
      ? String(row.stripe_customer_id)
      : undefined,
    discordWebhookUrl: row.discord_webhook_url
      ? String(row.discord_webhook_url)
      : undefined,
    telegramBotToken: row.telegram_bot_token
      ? String(row.telegram_bot_token)
      : undefined,
    telegramChatId: row.telegram_chat_id
      ? String(row.telegram_chat_id)
      : undefined,
    lastActiveAt: row.last_active_at
      ? String(row.last_active_at)
      : new Date().toISOString(),
  };
}

function mapUserToDb(u: ManagedUser) {
  return {
    id: u.id,
    auth_user_id: u.authUserId || null,
    email: u.email.toLowerCase(),
    name: u.name,
    role: u.role || "USER",
    status: u.status,
    plan_id: u.planId || "free",
    stripe_customer_id: u.stripeCustomerId || null,
    discord_webhook_url: u.discordWebhookUrl || null,
    telegram_bot_token: u.telegramBotToken || null,
    telegram_chat_id: u.telegramChatId || null,
    password_hash: u.passwordHash || null,
    session_ids: u.sessionIds || [],
    active_sessions: u.activeSessions ?? (u.sessionIds?.length || 0),
    last_active_at: u.lastActiveAt || new Date().toISOString(),
  };
}

async function writeConfigToSupabase(cfg: AdminConfig) {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { plans, tickers, ...settingsOnly } = cfg;

  const [plansRes, tickersRes, existingTickersRes, sysRes] = await Promise.all([
    sb.from("plans").upsert(plans.map(mapPlanToDb), { onConflict: "id" }),
    sb.from("ticker_configs").upsert(tickers.map(mapTickerToDb), { onConflict: "symbol" }),
    sb.from("ticker_configs").select("symbol"),
    sb.from("system_settings").upsert(
      {
        key: "admin_config",
        value: settingsOnly,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    ),
  ]);

  if (
    isMissingTableError(plansRes.error) ||
    isMissingTableError(tickersRes.error) ||
    isMissingTableError(sysRes.error)
  ) {
    invalidateSupabaseTableProbe();
    return;
  }

  // Delete any tickers removed from admin config
  if (existingTickersRes.data) {
    const keepSet = new Set(tickers.map((t) => t.symbol));
    const toDelete = existingTickersRes.data
      .map((r) => String(r.symbol))
      .filter((sym) => !keepSet.has(sym));
    if (toDelete.length > 0) {
      await sb.from("ticker_configs").delete().in("symbol", toDelete);
    }
  }
}

export async function getAdminConfig(): Promise<AdminConfig> {
  const localCfg = readLocalAdminConfig();

  if (!(await areSupabaseTablesReady())) {
    return localCfg;
  }

  const sb = getSupabaseAdmin();
  if (!sb) return localCfg;

  try {
    const [sysRes, plansRes, tickersRes] = await Promise.all([
      sb
        .from("system_settings")
        .select("value, updated_at")
        .eq("key", "admin_config")
        .maybeSingle(),
      sb.from("plans").select("*").order("price_monthly", { ascending: true }),
      sb.from("ticker_configs").select("*"),
    ]);

    if (
      isMissingTableError(sysRes.error) ||
      isMissingTableError(plansRes.error) ||
      isMissingTableError(tickersRes.error)
    ) {
      invalidateSupabaseTableProbe();
      return localCfg;
    }

    // Auto-seed fresh Supabase tables from local JSON config so API keys & settings carry over
    if (!sysRes.data || !plansRes.data?.length) {
      await writeConfigToSupabase(localCfg);
      return localCfg;
    }

    const dbPlans =
      plansRes.data && plansRes.data.length > 0
        ? plansRes.data.map((r) => mapDbPlanToPlan(r as Record<string, unknown>))
        : localCfg.plans;

    const dbTickers =
      tickersRes.data && tickersRes.data.length > 0
        ? tickersRes.data.map((r) =>
            mapDbTickerToTicker(r as Record<string, unknown>)
          )
        : localCfg.tickers;

    const merged = mergeWithDefaultConfig({
      ...((sysRes.data.value as Partial<AdminConfig>) || {}),
      plans: dbPlans,
      tickers: dbTickers,
      updatedAt: String(sysRes.data.updated_at || new Date().toISOString()),
    });

    return merged;
  } catch {
    return localCfg;
  }
}

export async function saveAdminConfig(
  patch: Partial<AdminConfig>,
  actor = "ADMIN",
  action = "UPDATE_CONFIG"
): Promise<AdminConfig> {
  const current = await getAdminConfig();
  const next: AdminConfig = {
    ...current,
    ...patch,
    features: {
      ...current.features,
      ...(patch.features || {}),
    },
    indicators: {
      ...(current.indicators || DEFAULT_CONFIG.indicators!),
      ...(patch.indicators || {}),
    },
    announcementBanner: {
      ...current.announcementBanner,
      ...(patch.announcementBanner || {}),
    },
    tickers: patch.tickers ?? current.tickers,
    plans: patch.plans ?? current.plans,
    updatedAt: new Date().toISOString(),
  };

  writeJsonFile(CONFIG_FILE, next);

  if (await areSupabaseTablesReady()) {
    try {
      await writeConfigToSupabase(next);
    } catch {
      // Non-fatal mirror failure; local JSON remains updated
    }
  }

  await appendAuditLog(
    actor,
    action,
    `Updated settings (${Object.keys(patch).join(", ")})`
  );
  return next;
}

export async function getManagedUsers(): Promise<ManagedUser[]> {
  const localUsers = readJsonFile<ManagedUser[]>(USERS_FILE, DEFAULT_USERS);

  if (!(await areSupabaseTablesReady())) {
    return localUsers;
  }

  const sb = getSupabaseAdmin();
  if (!sb) return localUsers;

  try {
    const { data, error } = await sb
      .from("app_users")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingTableError(error)) invalidateSupabaseTableProbe();
      return localUsers;
    }

    if (!data || data.length === 0) {
      // Ensure plans exist before inserting FK users
      const cfg = await getAdminConfig();
      await sb
        .from("plans")
        .upsert(cfg.plans.map(mapPlanToDb), { onConflict: "id" });
      await sb
        .from("app_users")
        .upsert(localUsers.map(mapUserToDb), { onConflict: "id" });
      return localUsers;
    }

    return data.map((r) => mapDbUserToUser(r as Record<string, unknown>));
  } catch {
    return localUsers;
  }
}

export async function saveManagedUsers(
  users: ManagedUser[]
): Promise<ManagedUser[]> {
  writeJsonFile(USERS_FILE, users);

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const cfg = readLocalAdminConfig();
        await sb
          .from("plans")
          .upsert(cfg.plans.map(mapPlanToDb), { onConflict: "id" });
        const { error } = await sb
          .from("app_users")
          .upsert(users.map(mapUserToDb), { onConflict: "id" });
        if (error && isMissingTableError(error)) {
          invalidateSupabaseTableProbe();
        }
      } catch {
        // Non-fatal
      }
    }
  }

  return users;
}

export async function upsertManagedUser(
  user: ManagedUser
): Promise<ManagedUser> {
  const existing = await getManagedUsers();
  const idx = existing.findIndex(
    (u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
  );
  const next =
    idx >= 0
      ? existing.map((u, i) => (i === idx ? user : u))
      : [user, ...existing];
  writeJsonFile(USERS_FILE, next);

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const cfg = readLocalAdminConfig();
        await sb
          .from("plans")
          .upsert(cfg.plans.map(mapPlanToDb), { onConflict: "id" });
        const { error } = await sb
          .from("app_users")
          .upsert(mapUserToDb(user), { onConflict: "id" });
        if (error && isMissingTableError(error)) {
          invalidateSupabaseTableProbe();
        }
      } catch {
        // Non-fatal
      }
    }
  }

  return user;
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  const localLogs = readJsonFile<AuditLogEntry[]>(LOGS_FILE, DEFAULT_LOGS);

  if (!(await areSupabaseTablesReady())) {
    return localLogs;
  }

  const sb = getSupabaseAdmin();
  if (!sb) return localLogs;

  try {
    const { data, error } = await sb
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150);

    if (error) {
      if (isMissingTableError(error)) invalidateSupabaseTableProbe();
      return localLogs;
    }

    if (!data || data.length === 0) {
      await sb.from("audit_logs").upsert(
        localLogs.slice(0, 150).map((l) => ({
          id: l.id,
          actor: l.actor,
          action: l.action,
          details: l.details,
          created_at: l.timestamp,
        })),
        { onConflict: "id" }
      );
      return localLogs;
    }

    return data.map((r) => ({
      id: String(r.id),
      timestamp: String(r.created_at),
      actor: String(r.actor),
      action: String(r.action),
      details: String(r.details),
    }));
  } catch {
    return localLogs;
  }
}

export async function appendAuditLog(
  actor: string,
  action: string,
  details: string
): Promise<AuditLogEntry[]> {
  const localLogs = readJsonFile<AuditLogEntry[]>(LOGS_FILE, DEFAULT_LOGS);
  const entry: AuditLogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    details,
  };
  const updatedLocal = [entry, ...localLogs].slice(0, 150);
  writeJsonFile(LOGS_FILE, updatedLocal);

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { error } = await sb.from("audit_logs").insert({
          id: entry.id,
          actor: entry.actor,
          action: entry.action,
          details: entry.details,
          created_at: entry.timestamp,
        });
        if (error && isMissingTableError(error)) {
          invalidateSupabaseTableProbe();
          return updatedLocal;
        }
        return await getAuditLogs();
      } catch {
        return updatedLocal;
      }
    }
  }

  return updatedLocal;
}

export async function syncLocalDataToSupabase(): Promise<{
  ok: boolean;
  error?: string;
  synced: {
    plans: number;
    tickers: number;
    users: number;
    logs: number;
    alerts: number;
    snapshots: number;
  };
}> {
  const ready = await areSupabaseTablesReady(true);
  const sb = getSupabaseAdmin();

  if (!ready || !sb) {
    return {
      ok: false,
      error:
        "Supabase tables are not created yet. Run supabase/schema.sql in Supabase SQL Editor first.",
      synced: {
        plans: 0,
        tickers: 0,
        users: 0,
        logs: 0,
        alerts: 0,
        snapshots: 0,
      },
    };
  }

  const localCfg = readLocalAdminConfig();
  const localUsers = readJsonFile<ManagedUser[]>(USERS_FILE, DEFAULT_USERS);
  const localLogs = readJsonFile<AuditLogEntry[]>(LOGS_FILE, DEFAULT_LOGS);
  const localAlerts = readJsonFile<AlertRule[]>(ALERTS_FILE, []);

  await writeConfigToSupabase(localCfg);

  await sb
    .from("app_users")
    .upsert(localUsers.map(mapUserToDb), { onConflict: "id" });

  await sb.from("audit_logs").upsert(
    localLogs.slice(0, 150).map((l) => ({
      id: l.id,
      actor: l.actor,
      action: l.action,
      details: l.details,
      created_at: l.timestamp,
    })),
    { onConflict: "id" }
  );

  if (localAlerts.length > 0) {
    await sb.from("alert_rules").upsert(
      localAlerts.map((a) => ({
        id: a.id,
        user_id: a.userId,
        ticker: a.ticker,
        target_price: a.targetPrice,
        condition: a.condition,
        channel: a.channel,
        discord_webhook_url: a.discordWebhookUrl || null,
        telegram_bot_token: a.telegramBotToken || null,
        telegram_chat_id: a.telegramChatId || null,
        triggered: a.triggered,
        triggered_at: a.triggeredAt || null,
        created_at: a.createdAt,
      })),
      { onConflict: "id" }
    );
  }

  let snapshotCount = 0;
  try {
    if (fs.existsSync(HISTORY_DIR)) {
      const files = fs
        .readdirSync(HISTORY_DIR)
        .filter((f) => f.endsWith(".jsonl"));
      const { count } = await sb
        .from("gex_snapshots")
        .select("*", { count: "exact", head: true });
      if ((count ?? 0) === 0) {
        const rows: Record<string, unknown>[] = [];
        for (const f of files) {
          const lines = fs
            .readFileSync(path.join(HISTORY_DIR, f), "utf-8")
            .trim()
            .split("\n")
            .filter(Boolean)
            .slice(-60);
          for (const line of lines) {
            const s = JSON.parse(line) as HistorySnapshot;
            rows.push({
              ticker: s.ticker,
              spot: s.spot,
              zero_gamma: s.zeroGamma,
              call_wall: s.callWall,
              put_wall: s.putWall,
              sum_gex_vol: s.sumGexVol,
              sum_gex_oi: s.sumGexOi,
              source: s.source,
              created_at: new Date(s.timestamp * 1000).toISOString(),
            });
          }
        }
        if (rows.length > 0) {
          await sb.from("gex_snapshots").insert(rows);
          snapshotCount = rows.length;
        }
      }
    }
  } catch {
    // Non-fatal snapshot seed
  }

  await appendAuditLog(
    "ADMIN",
    "SUPABASE_SYNC",
    "Synchronized local terminal config, plans, tickers, users, and logs to Supabase."
  );

  return {
    ok: true,
    synced: {
      plans: localCfg.plans.length,
      tickers: localCfg.tickers.length,
      users: localUsers.length,
      logs: localLogs.length,
      alerts: localAlerts.length,
      snapshots: snapshotCount,
    },
  };
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

// In-memory runtime health metrics across requests
const globalHealth: UpstreamHealth = {
  configuredKeyPresent: false,
  lastModeUsed: "DEMO_SIMULATED",
  lastUpstreamStatus: null,
  lastUpstreamLatencyMs: null,
  lastError: null,
  totalLiveCalls: 0,
  totalCacheHits: 0,
  totalDemoCalls: 0,
  total429Errors: 0,
};

export async function getUpstreamHealth(): Promise<UpstreamHealth> {
  const cfg = await getAdminConfig();
  return {
    ...globalHealth,
    configuredKeyPresent: Boolean(cfg.gexbotApiKey.trim()),
  };
}

export function recordHealthEvent(
  patch: Partial<UpstreamHealth> & {
    incLive?: boolean;
    incCache?: boolean;
    incDemo?: boolean;
    inc429?: boolean;
  }
) {
  if (patch.incLive) globalHealth.totalLiveCalls += 1;
  if (patch.incCache) globalHealth.totalCacheHits += 1;
  if (patch.incDemo) globalHealth.totalDemoCalls += 1;
  if (patch.inc429) globalHealth.total429Errors += 1;
  if (patch.lastModeUsed !== undefined)
    globalHealth.lastModeUsed = patch.lastModeUsed;
  if (patch.lastUpstreamStatus !== undefined)
    globalHealth.lastUpstreamStatus = patch.lastUpstreamStatus;
  if (patch.lastUpstreamLatencyMs !== undefined)
    globalHealth.lastUpstreamLatencyMs = patch.lastUpstreamLatencyMs;
  if (patch.lastError !== undefined) globalHealth.lastError = patch.lastError;
}
