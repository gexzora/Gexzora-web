import fs from "fs";
import path from "path";
import { getAdminConfig } from "./config-store";
import {
  areSupabaseTablesReady,
  getSupabaseAdmin,
  invalidateSupabaseTableProbe,
  isMissingTableError,
} from "./supabase";
import type { GexTerminalPayload, HistorySnapshot } from "./types";

const HISTORY_DIR = path.join(process.cwd(), "data", "history");
const lastRecordedMap = new Map<string, number>();

const etDateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Trading-session calendar date (New York) for a unix-seconds timestamp. */
export function etDate(unixSec: number): string {
  return etDateFmt.format(new Date(unixSec * 1000));
}

function readAll(ticker: string): HistorySnapshot[] {
  const filePath = path.join(HISTORY_DIR, `${ticker.toUpperCase()}.jsonl`);
  if (!fs.existsSync(filePath)) return [];
  const out: HistorySnapshot[] = [];
  for (const line of fs.readFileSync(filePath, "utf-8").split("\n")) {
    if (!line) continue;
    try {
      out.push(JSON.parse(line) as HistorySnapshot);
    } catch {
      // skip malformed line
    }
  }
  return out;
}

function ensureHistoryDir() {
  if (!fs.existsSync(HISTORY_DIR)) {
    fs.mkdirSync(HISTORY_DIR, { recursive: true });
  }
}

export async function recordSnapshotIfDue(payload: GexTerminalPayload) {
  try {
    const now = Date.now();
    const key = payload.ticker.toUpperCase();
    const last = lastRecordedMap.get(key) || 0;
    // Record at most once every 30 seconds per ticker
    if (now - last < 30_000) return;

    lastRecordedMap.set(key, now);
    ensureHistoryDir();

    const dt = new Date(now);
    const snap: HistorySnapshot = {
      timestamp: Math.floor(now / 1000),
      timeLabel: dt.toTimeString().slice(0, 8),
      dateLabel: dt.toISOString().slice(0, 10),
      ticker: key,
      spot: payload.spot,
      zeroGamma: payload.majors.zeroGamma,
      callWall: payload.majors.callWall,
      putWall: payload.majors.putWall,
      sumGexVol: payload.sumGexVol,
      sumGexOi: payload.sumGexOi,
      source: payload.source,
      strikes: payload.strikes
        .filter((s) => Math.abs(s.strike - payload.spot) <= payload.spot * 0.04)
        .map((s) => [s.strike, Math.round(s.netGexVol), Math.round(s.netGexOi)]),
    };

    const filePath = path.join(HISTORY_DIR, `${key}.jsonl`);
    fs.appendFileSync(filePath, `${JSON.stringify(snap)}\n`, "utf-8");

    // Trim local buffer to newest ~20k lines (≈ 15 trading days at 30s cadence)
    const content = fs.readFileSync(filePath, "utf-8").trim().split("\n");
    if (content.length > 12_000) {
      fs.writeFileSync(
        filePath,
        `${content.slice(-12_000).join("\n")}\n`,
        "utf-8"
      );
    }

    if (await areSupabaseTablesReady()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("gex_snapshots").insert({
          ticker: key,
          spot: snap.spot,
          zero_gamma: snap.zeroGamma,
          call_wall: snap.callWall,
          put_wall: snap.putWall,
          sum_gex_vol: snap.sumGexVol,
          sum_gex_oi: snap.sumGexOi,
          source: snap.source,
          created_at: dt.toISOString(),
        });
        if (error && isMissingTableError(error)) {
          invalidateSupabaseTableProbe();
        }
      }
    }
  } catch {
    // Non-fatal history write
  }
}

export async function getRecordedSnapshots(
  ticker: string
): Promise<HistorySnapshot[]> {
  const upper = ticker.toUpperCase();

  if (await areSupabaseTablesReady()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data, error } = await sb
          .from("gex_snapshots")
          .select("*")
          .eq("ticker", upper)
          .order("created_at", { ascending: false })
          .limit(150);

        if (error) {
          if (isMissingTableError(error)) invalidateSupabaseTableProbe();
        } else if (data && data.length > 0) {
          return data
            .slice()
            .reverse()
            .map((r) => {
              const dt = new Date(String(r.created_at));
              return {
                timestamp: Math.floor(dt.getTime() / 1000),
                timeLabel: dt.toTimeString().slice(0, 8),
                dateLabel: dt.toISOString().slice(0, 10),
                ticker: upper,
                spot: Number(r.spot),
                zeroGamma: Number(r.zero_gamma),
                callWall: Number(r.call_wall),
                putWall: Number(r.put_wall),
                sumGexVol: Number(r.sum_gex_vol),
                sumGexOi: Number(r.sum_gex_oi),
                source:
                  r.source === "LIVE_GEXBOT" ? "LIVE_GEXBOT" : "DEMO_SIMULATED",
              };
            });
        }
      } catch {
        // Fall through to local file
      }
    }
  }

  try {
    ensureHistoryDir();
    const filePath = path.join(HISTORY_DIR, `${upper}.jsonl`);
    if (!fs.existsSync(filePath)) return [];
    const lines = fs.readFileSync(filePath, "utf-8").trim().split("\n");
    return lines
      .filter(Boolean)
      .map((l) => JSON.parse(l) as HistorySnapshot)
      .slice(-150);
  } catch {
    return [];
  }
}

export async function getEodHistory(
  ticker: string,
  currentSpot: number,
  zeroGamma: number,
  callWall: number,
  putWall: number
): Promise<{ source: string; records: HistorySnapshot[] }> {
  const cfg = await getAdminConfig();
  const upper = ticker.toUpperCase();

  if (cfg.gexbotApiKey.trim() && cfg.dataMode !== "DEMO") {
    try {
      const baseUrl = cfg.gexbotBaseUrl.replace(/\/+$/, "");
      const res = await fetch(`${baseUrl}/hist/eod/${upper}`, {
        headers: {
          Authorization: `Bearer ${cfg.gexbotApiKey}`,
          "User-Agent": "GEXZORA-Terminal/2.0",
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const raw = await res.json();
        if (Array.isArray(raw) && raw.length > 0) {
          const mapped: HistorySnapshot[] = raw
            .slice(-20)
            .map((r: Record<string, unknown>) => ({
              timestamp: Number(r.timestamp || Math.floor(Date.now() / 1000)),
              timeLabel: "EOD",
              dateLabel: String(r.date || new Date().toISOString().slice(0, 10)),
              ticker: upper,
              spot: Number(r.spot || currentSpot),
              zeroGamma: Number(r.zero_gamma || zeroGamma),
              callWall: Number(r.mpos_vol || r.major_pos_vol || callWall),
              putWall: Number(r.mneg_vol || r.major_neg_vol || putWall),
              sumGexVol: Number(r.net_gex_vol || r.sum_gex_vol || 0),
              sumGexOi: Number(r.net_gex_oi || r.sum_gex_oi || 0),
              source: "LIVE_GEXBOT",
            }));
          return { source: "LIVE_GEXBOT_EOD", records: mapped };
        }
      }
    } catch {
      // Fall back to synthesized EOD anchor series
    }
  }

  // No provider history available: use what this terminal actually recorded —
  // the last real tick of each recorded session day (never fabricated values).
  const byDay = new Map<string, HistorySnapshot>();
  for (const r of preferLive(readAll(upper)).sort(
    (x, y) => x.timestamp - y.timestamp
  )) {
    byDay.set(etDate(r.timestamp), { ...r, dateLabel: etDate(r.timestamp) });
  }
  const records = [...byDay.values()].slice(-20);
  return { source: "RECORDED_DAILY_LAST_TICK", records };
}

/** Prefer real feed ticks; fall back to demo ticks only if that is all we have. */
function preferLive(rows: HistorySnapshot[]): HistorySnapshot[] {
  const live = rows.filter((r) => r.source === "LIVE_GEXBOT");
  return live.length > 0 ? live : rows;
}

/** Distinct recorded session dates (YYYY-MM-DD, New York, newest first). */
export async function getRecordedDates(ticker: string): Promise<string[]> {
  try {
    return [...new Set(readAll(ticker).map((r) => etDate(r.timestamp)))]
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

/** All recorded snapshots for one New York session date, oldest first. */
export async function getSnapshotsForDate(
  ticker: string,
  date: string
): Promise<HistorySnapshot[]> {
  try {
    const rows = readAll(ticker).filter((r) => etDate(r.timestamp) === date);
    return preferLive(rows)
      .map((r) => ({ ...r, dateLabel: date }))
      .sort((a, b) => a.timestamp - b.timestamp);
  } catch {
    return [];
  }
}
