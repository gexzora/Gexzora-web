import {
  getAdminConfig,
  recordHealthEvent,
} from "./config-store";
import { generateDemoGexPayload } from "./demo-engine";
import type {
  FuturesConversion,
  GexCategory,
  GexPackage,
  GexTerminalPayload,
  IntradayFlowPoint,
  MaxChangeSnapshot,
  StrikeData,
} from "./types";

interface CacheEntry {
  expiresAt: number;
  payload: GexTerminalPayload;
}

const gexCache = new Map<string, CacheEntry>();
// Rolling live session buffer so intraday OHLC + Orderflow subplots accumulate real GEXBot ticks
const liveHistoryMap = new Map<string, IntradayFlowPoint[]>();
// Cached futures conversion formula (refreshed every 10 minutes per symbol)
const futuresConvCache = new Map<
  string,
  {
    expiresAt: number;
    updatedAt: number;
    contract: string;
    multiplier: number;
    additive: number;
  }
>();

interface CachedCandles {
  expiresAt: number;
  bars: Array<{
    timestamp: number;
    timeLabel: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>;
}
const intradayCandleCache = new Map<string, CachedCandles>();

const TICKER_TO_YAHOO: Record<string, string> = {
  SPX: "^GSPC",
  NDX: "^NDX",
  RUT: "^RUT",
  VIX: "^VIX",
  DJX: "^DJI",
};

const etTimeFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatEtTimeLabel(unixSec: number): string {
  return etTimeFmt.format(new Date(unixSec * 1000)).toLowerCase();
}

async function fetchRealIntradayCandles(
  ticker: string
): Promise<CachedCandles["bars"]> {
  const upper = ticker.toUpperCase();
  const cached = intradayCandleCache.get(upper);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.bars;
  }

  const yahooSym = TICKER_TO_YAHOO[upper] ?? upper;
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      yahooSym
    )}?interval=2m&range=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return cached?.bars ?? [];
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    const timestamps: number[] = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0] ?? {};
    const opens: Array<number | null> = quote.open ?? [];
    const highs: Array<number | null> = quote.high ?? [];
    const lows: Array<number | null> = quote.low ?? [];
    const closes: Array<number | null> = quote.close ?? [];
    const vols: Array<number | null> = quote.volume ?? [];

    const bars: CachedCandles["bars"] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const ts = timestamps[i];
      const o = opens[i];
      const h = highs[i];
      const l = lows[i];
      const c = closes[i];
      if (
        typeof ts === "number" &&
        typeof o === "number" &&
        typeof h === "number" &&
        typeof l === "number" &&
        typeof c === "number" &&
        Number.isFinite(c) &&
        c > 0
      ) {
        bars.push({
          timestamp: ts,
          timeLabel: formatEtTimeLabel(ts),
          open: Number(o.toFixed(2)),
          high: Number(h.toFixed(2)),
          low: Number(l.toFixed(2)),
          close: Number(c.toFixed(2)),
          volume: typeof vols[i] === "number" && vols[i]! > 0 ? vols[i]! : 1500,
        });
      }
    }

    if (bars.length > 0) {
      intradayCandleCache.set(upper, { expiresAt: now + 35_000, bars });
      return bars;
    }
    return cached?.bars ?? [];
  } catch {
    return cached?.bars ?? [];
  }
}

const TICKER_TO_FUTURE: Record<string, string> = {
  SPX: "ES",
  SPY: "ES",
  NDX: "NQ",
  QQQ: "NQ",
  IWM: "RTY",
};
// Circuit breaker after consecutive upstream network failures so offline radar responds fast
let consecutiveNetworkFailures = 0;
let upstreamNetworkCooldownUntil = 0;

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const parsed = Number(v);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toPosNum(v: unknown, fallback = 0): number {
  const n = toNum(v, 0);
  return n > 0 ? n : fallback;
}

async function fetchGexbotJson(
  url: string,
  apiKey: string,
  timeoutMs = 10000
): Promise<{
  ok: boolean;
  status: number;
  data?: Record<string, unknown>;
  error?: string;
  latencyMs: number;
}> {
  if (Date.now() < upstreamNetworkCooldownUntil) {
    return {
      ok: false,
      status: 0,
      error: "Upstream network cooldown active; serving Demo fallback.",
      latencyMs: 0,
    };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "User-Agent": "GEXZORA-Terminal/2.0",
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Date.now() - start;
    consecutiveNetworkFailures = 0;
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        status: res.status,
        error: `HTTP ${res.status}: ${text.slice(0, 180) || res.statusText}`,
        latencyMs,
      };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: true, status: res.status, data, latencyMs };
  } catch (err) {
    consecutiveNetworkFailures += 1;
    if (consecutiveNetworkFailures >= 3) {
      upstreamNetworkCooldownUntil = Date.now() + 10_000;
    }
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "Network error",
      latencyMs: Date.now() - start,
    };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeStrikes(rawStrikes: unknown): StrikeData[] {
  if (!Array.isArray(rawStrikes)) return [];
  return rawStrikes
    .map((item): StrikeData | null => {
      if (Array.isArray(item)) {
        // Real GEXBot v2 tuple: [strike, gex_vol, gex_oi, [1m, 5m, 10m, 15m, 30m priors]]
        const strike = toNum(item[0]);
        const netGexVol = toNum(item[1]);
        const netGexOi = toNum(item[2]);
        const priors = Array.isArray(item[3])
          ? item[3].map((p) => toNum(p))
          : [];
        return {
          strike,
          callGexVol: netGexVol > 0 ? netGexVol : 0,
          putGexVol: netGexVol < 0 ? netGexVol : 0,
          netGexVol,
          callGexOi: netGexOi > 0 ? netGexOi : 0,
          putGexOi: netGexOi < 0 ? netGexOi : 0,
          netGexOi,
          priors,
          dex: 0,
          vanna: 0,
          charm: 0,
        };
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const strike = toNum(obj.strike_price ?? obj.strike);
        const callGexVol = toNum(obj.call_gex_vol ?? obj.call_gex);
        const putGexVol = -Math.abs(toNum(obj.put_gex_vol ?? obj.put_gex));
        const netGexVol = toNum(
          obj.net_gex_vol ?? obj.gex_vol,
          callGexVol + putGexVol
        );
        const callGexOi = toNum(obj.call_gex_oi, callGexVol > 0 ? callGexVol : 0);
        const putGexOi = -Math.abs(
          toNum(obj.put_gex_oi, putGexVol < 0 ? putGexVol : 0)
        );
        const netGexOi = toNum(
          obj.net_gex_oi ?? obj.gex_oi,
          callGexOi + putGexOi
        );
        return {
          strike,
          callGexVol,
          putGexVol,
          netGexVol,
          callGexOi,
          putGexOi,
          netGexOi,
          dex: toNum(obj.dex ?? obj.delta_exposure),
          vanna: toNum(obj.vanna ?? obj.vanna_exposure),
          charm: toNum(obj.charm ?? obj.charm_exposure),
        };
      }
      return null;
    })
    .filter((s): s is StrikeData => s !== null && s.strike > 0)
    .sort((a, b) => a.strike - b.strike);
}

function mergeMiniContractsGreek(
  strikes: StrikeData[],
  rawContracts: unknown,
  field: "dex" | "vanna" | "charm"
) {
  if (!Array.isArray(rawContracts)) return;
  const map = new Map<number, number>();
  for (const row of rawContracts) {
    if (Array.isArray(row) && row.length >= 4) {
      const strike = toNum(row[0]);
      const val = toNum(row[3]);
      if (strike > 0) map.set(strike, val);
    }
  }
  for (const s of strikes) {
    const v = map.get(s.strike);
    if (v !== undefined) s[field] = v;
  }
}

function normalizePairTuple(val: unknown): [number, number] {
  if (Array.isArray(val) && val.length >= 2) {
    return [toNum(val[0]), toNum(val[1])];
  }
  return [0, 0];
}

function extractMaxChange(
  cData: Record<string, unknown>,
  mcData?: Record<string, unknown>
): MaxChangeSnapshot {
  // Prefer max_priors array returned directly in GEXBot v2 chain payload
  if (Array.isArray(cData.max_priors) && cData.max_priors.length >= 6) {
    return {
      current: normalizePairTuple(cData.max_priors[0]),
      one: normalizePairTuple(cData.max_priors[1]),
      five: normalizePairTuple(cData.max_priors[2]),
      ten: normalizePairTuple(cData.max_priors[3]),
      fifteen: normalizePairTuple(cData.max_priors[4]),
      thirty: normalizePairTuple(cData.max_priors[5]),
    };
  }
  const src = mcData || {};
  return {
    current: normalizePairTuple(src.current),
    one: normalizePairTuple(src.one),
    five: normalizePairTuple(src.five),
    ten: normalizePairTuple(src.ten),
    fifteen: normalizePairTuple(src.fifteen),
    thirty: normalizePairTuple(src.thirty),
  };
}

async function buildLiveIntradayFlow(
  ticker: string,
  category: GexCategory,
  spot: number,
  sumGexVol: number,
  sumGexOi: number,
  flowMetrics?: {
    gexFlowDelta: number;
    dexFlow: number;
    aggDex: number;
    vannaFlow: number;
    charmFlow: number;
  }
): Promise<IntradayFlowPoint[]> {
  const key = `${ticker}:${category}`;
  const nowSec = Math.floor(Date.now() / 1000);
  const timeLabel = formatEtTimeLabel(nowSec);

  const realBars = await fetchRealIntradayCandles(ticker);
  let arr = liveHistoryMap.get(key) ?? [];

  const prev = arr[arr.length - 1];
  const gexDelta =
    flowMetrics?.gexFlowDelta ??
    (prev ? Math.round(sumGexVol - prev.netGexVol) : 0);

  if (realBars.length >= 4) {
    const lastIdx = realBars.length - 1;
    const lastBarClose = realBars[lastIdx].close;
    const isCloseMatch =
      Math.abs(spot - lastBarClose) / Math.max(1, lastBarClose) <= 0.03;

    const points: IntradayFlowPoint[] = realBars.map((b, idx) => {
      const progress = realBars.length > 1 ? idx / lastIdx : 1;
      const closeVal = idx === lastIdx && isCloseMatch ? spot : b.close;
      const highVal =
        idx === lastIdx && isCloseMatch ? Math.max(b.high, spot) : b.high;
      const lowVal =
        idx === lastIdx && isCloseMatch ? Math.min(b.low, spot) : b.low;

      return {
        timeLabel: b.timeLabel,
        timestamp: b.timestamp,
        open: b.open,
        high: Number(highVal.toFixed(2)),
        low: Number(lowVal.toFixed(2)),
        close: Number(closeVal.toFixed(2)),
        spot: Number(closeVal.toFixed(2)),
        volume: b.volume,
        netGexVol: Math.round(sumGexVol * (0.45 + 0.55 * progress)),
        netGexOi: sumGexOi,
        tidePressure: Math.max(
          -100,
          Math.min(100, Math.round((gexDelta / 100 || 0) * progress))
        ),
        gexFlowDelta: idx === lastIdx ? gexDelta : Math.round(gexDelta * 0.4),
        dexFlow: flowMetrics?.dexFlow ?? 0,
        aggDex: flowMetrics?.aggDex ?? 0,
        vannaFlow: flowMetrics?.vannaFlow ?? 0,
        charmFlow: flowMetrics?.charmFlow ?? 0,
      };
    });
    liveHistoryMap.set(key, points.slice(-160));
    return points;
  }

  // Offline fallback: clean stepped session drift (never cyclic sine dots)
  if (arr.length === 0) {
    arr = [];
    const baseStep = Math.max(0.4, spot * 0.0005);
    let cursorPx = spot - baseStep * 2.5;
    for (let i = 24; i >= 1; i--) {
      const ts = nowSec - i * 120;
      const open = Number(cursorPx.toFixed(2));
      const drift =
        i === 1
          ? spot - open
          : (((i * 17) % 11) - 4.8) * baseStep * 0.14;
      const close = Number((open + drift).toFixed(2));
      const wick = Math.max(baseStep * 0.25, Math.abs(close - open) * 0.6);
      arr.push({
        timeLabel: formatEtTimeLabel(ts),
        timestamp: ts,
        open,
        high: Number((Math.max(open, close) + wick).toFixed(2)),
        low: Number((Math.min(open, close) - wick).toFixed(2)),
        close,
        spot: close,
        volume: 1800,
        netGexVol: Math.round(sumGexVol * (0.65 + ((25 - i) / 25) * 0.35)),
        netGexOi: sumGexOi,
        tidePressure: 0,
        gexFlowDelta: 0,
        dexFlow: flowMetrics?.dexFlow ?? 0,
        aggDex: flowMetrics?.aggDex ?? 0,
        vannaFlow: flowMetrics?.vannaFlow ?? 0,
        charmFlow: flowMetrics?.charmFlow ?? 0,
      });
      cursorPx = close;
    }
  }

  const prevClose = arr[arr.length - 1]?.close ?? spot;
  const point: IntradayFlowPoint = {
    timeLabel,
    timestamp: nowSec,
    open: prevClose,
    high: Number(Math.max(prevClose, spot).toFixed(2)),
    low: Number(Math.min(prevClose, spot).toFixed(2)),
    close: spot,
    spot,
    volume: 2200,
    netGexVol: sumGexVol,
    netGexOi: sumGexOi,
    tidePressure: Math.max(-100, Math.min(100, Math.round(gexDelta / 100 || 0))),
    gexFlowDelta: gexDelta,
    dexFlow: flowMetrics?.dexFlow ?? 0,
    aggDex: flowMetrics?.aggDex ?? 0,
    vannaFlow: flowMetrics?.vannaFlow ?? 0,
    charmFlow: flowMetrics?.charmFlow ?? 0,
  };

  const nextArr = [...arr, point].slice(-120);
  liveHistoryMap.set(key, nextArr);
  return nextArr;
}

export async function getGexData(
  ticker: string,
  pkg: GexPackage = "classic",
  category: GexCategory = "zero"
): Promise<GexTerminalPayload> {
  const cfg = await getAdminConfig();
  const upperTicker = ticker.toUpperCase();
  const cacheKey = `${upperTicker}:${pkg}:${category}:${cfg.dataMode}`;
  const now = Date.now();

  const cached = gexCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    recordHealthEvent({ incCache: true });
    return {
      ...cached.payload,
      cacheHit: true,
    };
  }

  const hasKey = Boolean(cfg.gexbotApiKey.trim());
  const shouldUseLive =
    cfg.dataMode === "LIVE" || (cfg.dataMode === "AUTO" && hasKey);

  if (!shouldUseLive) {
    const demo = generateDemoGexPayload(upperTicker, pkg, category);
    recordHealthEvent({
      incDemo: true,
      lastModeUsed: "DEMO_SIMULATED",
      lastError: null,
    });
    gexCache.set(cacheKey, {
      expiresAt: now + Math.max(1, cfg.cacheTtlSeconds) * 1000,
      payload: demo,
    });
    return demo;
  }

  if (!hasKey) {
    const msg = "Data Mode is set to LIVE, but no upstream API Key is configured.";
    if (cfg.fallbackToDemoOnError) {
      const demo = generateDemoGexPayload(upperTicker, pkg, category, msg);
      recordHealthEvent({
        incDemo: true,
        lastModeUsed: "DEMO_SIMULATED",
        lastError: msg,
      });
      return demo;
    }
    throw new Error(msg);
  }

  const baseUrl = cfg.gexbotBaseUrl.replace(/\/+$/, "");

  // When pkg === "orderflow", pull classic/zero for strike ladder + /orderflow/orderflow for real-time flow velocity
  const chainPkg = pkg === "state" ? "state" : "classic";
  const chainUrl = `${baseUrl}/${upperTicker}/${chainPkg}/${category}`;
  const stateCatSuffix = category === "one" ? "one" : "zero";

  const requests: Promise<
    { ok: boolean; status: number; data?: Record<string, unknown>; error?: string; latencyMs: number }
  >[] = [fetchGexbotJson(chainUrl, cfg.gexbotApiKey)];

  // Fetch Orderflow metrics when in Flow Velocity tab (or fallback gracefully)
  if (pkg === "orderflow") {
    requests.push(
      fetchGexbotJson(`${baseUrl}/${upperTicker}/orderflow/orderflow`, cfg.gexbotApiKey)
    );
  } else if (pkg === "state") {
    // Fetch real Delta (DEX), Vanna, Charm state chains in parallel
    requests.push(
      fetchGexbotJson(`${baseUrl}/${upperTicker}/state/delta_${stateCatSuffix}`, cfg.gexbotApiKey),
      fetchGexbotJson(`${baseUrl}/${upperTicker}/state/vanna_${stateCatSuffix}`, cfg.gexbotApiKey),
      fetchGexbotJson(`${baseUrl}/${upperTicker}/state/charm_${stateCatSuffix}`, cfg.gexbotApiKey)
    );
  }

  const targetFuture =
    cfg.features.futuresConversion ? TICKER_TO_FUTURE[upperTicker] || null : null;

  const convKey = targetFuture ? `${upperTicker}:${targetFuture}` : null;
  const cachedConv = convKey ? futuresConvCache.get(convKey) : undefined;
  const convPromise =
    convKey && targetFuture && (!cachedConv || cachedConv.expiresAt <= now)
      ? fetchGexbotJson(
          `${baseUrl}/futures/conversion?ticker=${upperTicker}&future=${targetFuture}`,
          cfg.gexbotApiKey
        )
      : Promise.resolve(null);

  const [results, convRes] = await Promise.all([
    Promise.all(requests),
    convPromise,
  ]);

  const chainRes = results[0];

  if (!chainRes.ok || !chainRes.data) {
    const is429 = chainRes.status === 429;
    recordHealthEvent({
      inc429: is429,
      lastUpstreamStatus: chainRes.status,
      lastUpstreamLatencyMs: chainRes.latencyMs,
      lastError: chainRes.error || "Unknown upstream feed failure",
    });

    if (cfg.fallbackToDemoOnError) {
      const demo = generateDemoGexPayload(
        upperTicker,
        pkg,
        category,
        `Upstream feed fallback (${chainRes.error || "error"})`
      );
      recordHealthEvent({
        incDemo: true,
        lastModeUsed: "DEMO_SIMULATED",
      });
      return demo;
    }
    throw new Error(chainRes.error || "Failed to fetch live market data");
  }

  recordHealthEvent({
    incLive: true,
    lastModeUsed: "LIVE_GEXBOT",
    lastUpstreamStatus: chainRes.status,
    lastUpstreamLatencyMs: chainRes.latencyMs,
    lastError: null,
  });

  const cData = chainRes.data;
  const spot = toPosNum(cData.spot, 100);
  const strikes = normalizeStrikes(cData.strikes);

  // Derive structural fallbacks from strikes / OI when premarket Volume or state/zero sends 0
  const maxPosOiStrike =
    strikes.reduce<{ strike: number; val: number }>(
      (best, s) => (s.netGexOi > best.val ? { strike: s.strike, val: s.netGexOi } : best),
      { strike: spot, val: -Infinity }
    ).strike || spot;
  const maxNegOiStrike =
    strikes.reduce<{ strike: number; val: number }>(
      (best, s) => (s.netGexOi < best.val ? { strike: s.strike, val: s.netGexOi } : best),
      { strike: spot, val: Infinity }
    ).strike || spot;

  const rawPosOi = toPosNum(cData.major_pos_oi ?? cData.mpos_oi, maxPosOiStrike);
  const rawNegOi = toPosNum(cData.major_neg_oi ?? cData.mneg_oi, maxNegOiStrike);
  const majorPosVol = toPosNum(cData.major_pos_vol ?? cData.mpos_vol, rawPosOi);
  const majorNegVol = toPosNum(cData.major_neg_vol ?? cData.mneg_vol, rawNegOi);
  const majorPosOi = rawPosOi;
  const majorNegOi = rawNegOi;

  // Estimate flip strike from strikes nearest spot if upstream zero_gamma is 0 (e.g. state/zero or premarket)
  let computedFlip = spot;
  const nearSpotStrikes = strikes.filter(
    (s) => Math.abs(s.strike - spot) <= spot * 0.04
  );
  for (let i = 1; i < nearSpotStrikes.length; i++) {
    const prev = nearSpotStrikes[i - 1];
    const curr = nearSpotStrikes[i];
    const prevNet = prev.netGexVol !== 0 ? prev.netGexVol : prev.netGexOi;
    const currNet = curr.netGexVol !== 0 ? curr.netGexVol : curr.netGexOi;
    if ((prevNet <= 0 && currNet >= 0) || (prevNet >= 0 && currNet <= 0)) {
      computedFlip = Number(((prev.strike + curr.strike) / 2).toFixed(2));
      break;
    }
  }
  const zeroGamma = toPosNum(cData.zero_gamma ?? cData.vol_0_gamma, computedFlip);

  // Merge real State DEX / Vanna / Charm mini_contracts if available
  if (pkg === "state") {
    const deltaRes = results[1];
    const vannaRes = results[2];
    const charmRes = results[3];
    if (deltaRes?.ok && deltaRes.data?.mini_contracts) {
      mergeMiniContractsGreek(strikes, deltaRes.data.mini_contracts, "dex");
    }
    if (vannaRes?.ok && vannaRes.data?.mini_contracts) {
      mergeMiniContractsGreek(strikes, vannaRes.data.mini_contracts, "vanna");
    }
    if (charmRes?.ok && charmRes.data?.mini_contracts) {
      mergeMiniContractsGreek(strikes, charmRes.data.mini_contracts, "charm");
    }
  }

  const sumGexVol = toNum(
    cData.sum_gex_vol ?? cData.net_gex_vol,
    strikes.reduce((acc, s) => acc + s.netGexVol, 0)
  );
  const sumGexOi = toNum(
    cData.sum_gex_oi ?? cData.net_gex_oi,
    strikes.reduce((acc, s) => acc + s.netGexOi, 0)
  );

  const maxChange = extractMaxChange(cData);

  let flowMetrics:
    | {
        gexFlowDelta: number;
        dexFlow: number;
        aggDex: number;
        vannaFlow: number;
        charmFlow: number;
      }
    | undefined;

  if (pkg === "orderflow" && results[1]?.ok && results[1].data) {
    const of = results[1].data;
    flowMetrics = {
      gexFlowDelta: toNum(of.gexoflow ?? of.zgr),
      dexFlow: toNum(of.dexoflow),
      aggDex: toNum(of.agg_dex),
      vannaFlow: toNum(of.zvanna),
      charmFlow: toNum(of.zcharm),
    };
  }

const DEFAULT_FUTURES_FORMULA: Record<
  string,
  { contract: string; multiplier: number; additive: number }
> = {
  SPX: { contract: "ES", multiplier: 1, additive: 5.01 },
  SPY: { contract: "ES", multiplier: 10, additive: 5.01 },
  NDX: { contract: "NQ", multiplier: 1, additive: 23.24 },
  QQQ: { contract: "NQ", multiplier: 40, additive: 23.24 },
};

  let futures: FuturesConversion | undefined;
  if (targetFuture && convKey) {
    let convFormula = cachedConv;
    if (convRes?.ok && convRes.data) {
      convFormula = {
        expiresAt: now + 10 * 60_000,
        updatedAt: now,
        contract: String(convRes.data.future_contract || targetFuture),
        multiplier: toPosNum(convRes.data.multiplier, 1),
        additive: toNum(convRes.data.additive, 0),
      };
      futuresConvCache.set(convKey, convFormula);
    } else if (!convFormula && DEFAULT_FUTURES_FORMULA[upperTicker]) {
      const fb = DEFAULT_FUTURES_FORMULA[upperTicker];
      convFormula = {
        expiresAt: now + 60_000,
        updatedAt: now,
        contract: fb.contract,
        multiplier: fb.multiplier,
        additive: fb.additive,
      };
    }

    if (convFormula) {
      const m = convFormula.multiplier;
      const a = convFormula.additive;
      const conv = (p: number) => Number((p * m + a).toFixed(2));
      futures = {
        pair: `${targetFuture}_${upperTicker}`,
        futuresSymbol: targetFuture,
        contract: convFormula.contract,
        multiplier: m,
        additive: a,
        basis: Number((conv(spot) - spot).toFixed(2)),
        futuresSpot: conv(spot),
        futuresZeroGamma: conv(zeroGamma),
        futuresCallWall: conv(majorPosVol),
        futuresPutWall: conv(majorNegVol),
        convUpdatedAt: Math.floor((convFormula.updatedAt ?? now) / 1000),
      };
    }
  }

  const intradayFlow = await buildLiveIntradayFlow(
    upperTicker,
    category,
    spot,
    sumGexVol,
    sumGexOi,
    flowMetrics
  );

  const regime =
    spot > zeroGamma
      ? "POSITIVE_GAMMA"
      : spot < zeroGamma
      ? "NEGATIVE_GAMMA"
      : "NEUTRAL_FLIP";

  const regimeBrief =
    regime === "POSITIVE_GAMMA"
      ? `${upperTicker} Spot (${spot}) is trading ABOVE Zero Gamma (${zeroGamma}), meaning dealers tend to dampen intraday volatility. Watch Call Wall resistance at ${majorPosVol}.`
      : regime === "NEGATIVE_GAMMA"
      ? `${upperTicker} Spot (${spot}) is trading BELOW Zero Gamma (${zeroGamma}), meaning dealers tend to amplify directional swings. Watch Put Wall support at ${majorNegVol}.`
      : `${upperTicker} Spot (${spot}) is right on the Zero Gamma Flip (${zeroGamma}) between ${majorNegVol} and ${majorPosVol}.`;

  const payload: GexTerminalPayload = {
    source: "LIVE_GEXBOT",
    timestamp: toNum(cData.timestamp, Math.floor(now / 1000)),
    cachedAt: now,
    cacheHit: false,
    ticker: upperTicker,
    package: pkg,
    category,
    spot,
    sumGexVol,
    sumGexOi,
    majors: {
      zeroGamma,
      majorPosVol,
      majorNegVol,
      majorPosOi,
      majorNegOi,
      callWall: majorPosVol,
      putWall: majorNegVol,
    },
    maxChange,
    strikes,
    intradayFlow,
    futures,
    regime,
    aiSummary: regimeBrief,
  };

  if (cfg.cacheTtlSeconds > 0) {
    gexCache.set(cacheKey, {
      expiresAt: now + cfg.cacheTtlSeconds * 1000,
      payload,
    });
  }

  return payload;
}

export function clearGexCache() {
  gexCache.clear();
  liveHistoryMap.clear();
}

export async function testGexbotKey(apiKey: string, baseUrl: string) {
  const cleanUrl = baseUrl.replace(/\/+$/, "");
  const [tickersRes, spxRes] = await Promise.all([
    fetchGexbotJson(`${cleanUrl}/tickers`, apiKey),
    fetchGexbotJson(`${cleanUrl}/SPX/classic/zero/majors`, apiKey),
  ]);

  return {
    tickersEndpointOk: tickersRes.ok,
    authEndpointOk: spxRes.ok,
    status: spxRes.status,
    latencyMs: spxRes.latencyMs,
    error: spxRes.ok ? null : spxRes.error || "Authentication test failed",
    sampleData: spxRes.data || null,
  };
}
