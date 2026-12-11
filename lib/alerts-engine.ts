import fs from "fs";
import path from "path";
import { appendAuditLog } from "./config-store";
import {
  areSupabaseTablesReady,
  getSupabaseAdmin,
  invalidateSupabaseTableProbe,
  isMissingTableError,
} from "./supabase";
import type { AlertRule } from "./types";

const ALERTS_FILE = path.join(process.cwd(), "data", "alerts.json");

function ensureDir() {
  const dir = path.dirname(ALERTS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readLocalAlerts(): AlertRule[] {
  try {
    ensureDir();
    if (!fs.existsSync(ALERTS_FILE)) {
      fs.writeFileSync(ALERTS_FILE, "[]", "utf-8");
      return [];
    }
    return JSON.parse(fs.readFileSync(ALERTS_FILE, "utf-8")) as AlertRule[];
  } catch {
    return [];
  }
}

function writeLocalAlerts(alerts: AlertRule[]) {
  ensureDir();
  fs.writeFileSync(ALERTS_FILE, JSON.stringify(alerts, null, 2), "utf-8");
}

function mapDbAlertToRule(row: Record<string, unknown>): AlertRule {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    ticker: String(row.ticker),
    targetPrice: Number(row.target_price),
    condition:
      row.condition === "ABOVE" || row.condition === "BELOW"
        ? row.condition
        : "NEAR",
    channel:
      row.channel === "DISCORD" || row.channel === "TELEGRAM"
        ? row.channel
        : "WEB",
    discordWebhookUrl: row.discord_webhook_url
      ? String(row.discord_webhook_url)
      : undefined,
    telegramBotToken: row.telegram_bot_token
      ? String(row.telegram_bot_token)
      : undefined,
    telegramChatId: row.telegram_chat_id
      ? String(row.telegram_chat_id)
      : undefined,
    triggered: Boolean(row.triggered),
    triggeredAt: row.triggered_at ? String(row.triggered_at) : undefined,
    createdAt: String(row.created_at),
  };
}

function mapRuleToDb(rule: AlertRule) {
  return {
    id: rule.id,
    user_id: rule.userId,
    ticker: rule.ticker,
    target_price: rule.targetPrice,
    condition: rule.condition,
    channel: rule.channel,
    discord_webhook_url: rule.discordWebhookUrl || null,
    telegram_bot_token: rule.telegramBotToken || null,
    telegram_chat_id: rule.telegramChatId || null,
    triggered: rule.triggered,
    triggered_at: rule.triggeredAt || null,
    created_at: rule.createdAt,
  };
}

export async function getAlerts(userId?: string): Promise<AlertRule[]> {
  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        let query = sb
          .from("alert_rules")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);
        if (userId) {
          query = query.or(`user_id.eq.${userId},user_id.eq.guest`);
        }
        const { data, error } = await query;
        if (error) {
          if (isMissingTableError(error)) invalidateSupabaseTableProbe();
        } else if (data) {
          return data.map((r) => mapDbAlertToRule(r as Record<string, unknown>));
        }
      } catch {
        // Fallback to local
      }
    }
  }

  const all = readLocalAlerts();
  return userId
    ? all.filter((a) => a.userId === userId || a.userId === "guest")
    : all;
}

export async function saveAlerts(alerts: AlertRule[]) {
  writeLocalAlerts(alerts);

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb && alerts.length > 0) {
      const { error } = await sb
        .from("alert_rules")
        .upsert(alerts.map(mapRuleToDb), { onConflict: "id" });
      if (error && isMissingTableError(error)) {
        invalidateSupabaseTableProbe();
      }
    }
  }
}

export async function createAlertRule(
  input: Omit<AlertRule, "id" | "triggered" | "createdAt">
): Promise<AlertRule> {
  const rule: AlertRule = {
    ...input,
    id: `al_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    triggered: false,
    createdAt: new Date().toISOString(),
  };

  const local = readLocalAlerts();
  writeLocalAlerts([rule, ...local].slice(0, 200));

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { error } = await sb.from("alert_rules").insert(mapRuleToDb(rule));
      if (error && isMissingTableError(error)) {
        invalidateSupabaseTableProbe();
      }
    }
  }

  return rule;
}

export async function deleteAlertRule(id: string) {
  const local = readLocalAlerts();
  writeLocalAlerts(local.filter((a) => a.id !== id));

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { error } = await sb.from("alert_rules").delete().eq("id", id);
      if (error && isMissingTableError(error)) {
        invalidateSupabaseTableProbe();
      }
    }
  }
}

async function dispatchWebhook(rule: AlertRule, currentSpot: number) {
  const message = `GEXZORA ALERT: ${rule.ticker} hit ${rule.targetPrice} (Live Spot: ${currentSpot.toFixed(2)}, Rule: ${rule.condition})`;

  if (rule.channel === "DISCORD" && rule.discordWebhookUrl) {
    try {
      await fetch(rule.discordWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "GEXZORA Alerts",
          embeds: [
            {
              title: `${rule.ticker} Structural Level Triggered`,
              description: message,
              color: 1940464,
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
      await appendAuditLog("ALERTS", "DISCORD_SENT", message);
    } catch {
      await appendAuditLog(
        "ALERTS",
        "DISCORD_FAIL",
        `Failed webhook for ${rule.ticker}`
      );
    }
  } else if (
    rule.channel === "TELEGRAM" &&
    rule.telegramBotToken &&
    rule.telegramChatId
  ) {
    try {
      await fetch(
        `https://api.telegram.org/bot${rule.telegramBotToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: rule.telegramChatId,
            text: message,
          }),
        }
      );
      await appendAuditLog("ALERTS", "TELEGRAM_SENT", message);
    } catch {
      await appendAuditLog(
        "ALERTS",
        "TELEGRAM_FAIL",
        `Failed Telegram alert for ${rule.ticker}`
      );
    }
  }
}

export async function evaluateAlerts(ticker: string, spot: number) {
  const all = await getAlerts();
  let changed = false;

  for (const rule of all) {
    if (rule.triggered) continue;
    if (rule.ticker.toUpperCase() !== ticker.toUpperCase()) continue;

    const tol = spot * 0.0015;
    const hit =
      (rule.condition === "NEAR" && Math.abs(spot - rule.targetPrice) <= tol) ||
      (rule.condition === "ABOVE" && spot >= rule.targetPrice) ||
      (rule.condition === "BELOW" && spot <= rule.targetPrice);

    if (hit) {
      rule.triggered = true;
      rule.triggeredAt = new Date().toISOString();
      changed = true;
      await dispatchWebhook(rule, spot);
    }
  }

  if (changed) {
    await saveAlerts(all);
  }
}
