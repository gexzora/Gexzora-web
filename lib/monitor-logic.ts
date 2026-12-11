import type { GexTerminalPayload, StrikeData } from "./types";

export type RegimeState = "POSITIVE" | "NEGATIVE" | "NEUTRAL";
export type Conviction = "HIGH" | "MEDIUM" | "LOW";
export type FlowSignal = "PIN" | "ABOVE" | "BELOW" | "QUIET";
export type ScenarioId = "positive" | "negative" | "neutral" | "breakout";

export interface MonitorRegime {
  state: RegimeState;
  conviction: Conviction;
  spot: number;
  zeroGamma: number;
  delta: number;
  guidance: string;
}

export interface WallRow {
  strike: number;
  net: number;
  /** 0..1 magnitude relative to the largest wall shown */
  magnitude: number;
  strongest: boolean;
}

export interface FlowRow {
  label: string;
  strike: number;
  value: number;
  magnitude: number;
}

export interface MonitorFlow {
  signal: FlowSignal;
  focusStrike: number | null;
  headline: string;
  rows: FlowRow[];
}

export interface MonitorModel {
  regime: MonitorRegime;
  walls: WallRow[];
  flow: MonitorFlow;
  scenario: ScenarioId;
}

export const REGIME_GUIDANCE: Record<RegimeState, string> = {
  POSITIVE:
    "Mean-reverting / range-bound. Fade ONLY the strongest walls; scalp toward the magnet.",
  NEGATIVE:
    "Trend / acceleration regime. Dealers chase price — don't fade moves, trade with momentum.",
  NEUTRAL:
    "Price is sitting on the zero-gamma flip. No dealer edge either way — stand aside until it resolves.",
};

function strikeStep(strikes: StrikeData[]): number {
  const sorted = strikes.map((s) => s.strike).sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 1; i < sorted.length; i++) {
    const d = sorted[i] - sorted[i - 1];
    if (d > 0 && d < best) best = d;
  }
  return Number.isFinite(best) ? best : 1;
}

export function buildMonitorModel(
  payload: GexTerminalPayload,
  conv: (p: number) => number,
  maxWalls = 8
): MonitorModel {
  const spot = conv(payload.spot);
  const zeroGamma = conv(payload.majors.zeroGamma);
  const delta = spot - zeroGamma;
  const pct = spot > 0 ? Math.abs(delta) / spot : 0;

  const state: RegimeState =
    pct < 0.001 ? "NEUTRAL" : delta > 0 ? "POSITIVE" : "NEGATIVE";
  const conviction: Conviction =
    pct >= 0.004 ? "HIGH" : pct >= 0.0015 ? "MEDIUM" : "LOW";

  const regime: MonitorRegime = {
    state,
    conviction,
    spot,
    zeroGamma,
    delta,
    guidance: REGIME_GUIDANCE[state],
  };

  // ---- Walls: largest net dealer gamma near spot
  const useOi = !payload.strikes.some((s) => Math.abs(s.netGexVol) >= 0.01);
  const val = (s: StrikeData) => (useOi ? s.netGexOi : s.netGexVol);
  const near = payload.strikes.filter(
    (s) => Math.abs(s.strike - payload.spot) <= payload.spot * 0.03
  );
  const pool = near.length >= 4 ? near : payload.strikes;
  const top = [...pool]
    .sort((a, b) => Math.abs(val(b)) - Math.abs(val(a)))
    .slice(0, maxWalls);
  const maxAbs = Math.max(1, ...top.map((s) => Math.abs(val(s))));
  const maxPos = top.filter((s) => val(s) > 0).sort((a, b) => val(b) - val(a))[0];
  const maxNeg = top.filter((s) => val(s) < 0).sort((a, b) => val(a) - val(b))[0];
  const walls: WallRow[] = top
    .map((s) => ({
      strike: conv(s.strike),
      net: val(s),
      magnitude: Math.abs(val(s)) / maxAbs,
      strongest: s === maxPos || s === maxNeg,
    }))
    .sort((a, b) => b.strike - a.strike);

  // ---- Flow: where is fresh gamma concentrating across lookbacks?
  const mc = payload.maxChange;
  const rowsRaw: [string, [number, number]][] = [
    ["now", mc.current],
    ["1m", mc.one],
    ["5m", mc.five],
    ["10m", mc.ten],
    ["15m", mc.fifteen],
    ["30m", mc.thirty],
  ];
  const valid = rowsRaw.filter(([, [k]]) => k > 0);
  const maxFlow = Math.max(0.0001, ...valid.map(([, [, v]]) => Math.abs(v)));
  const rows: FlowRow[] = valid.map(([label, [k, v]]) => ({
    label,
    strike: conv(k),
    value: v,
    magnitude: Math.abs(v) / maxFlow,
  }));

  const step = strikeStep(payload.strikes) * Math.abs(conv(1) - conv(0) || 1);
  const totalW = valid.reduce((a, [, [, v]]) => a + Math.abs(v), 0);
  let signal: FlowSignal = "QUIET";
  let focusStrike: number | null = null;
  let headline = "No meaningful fresh gamma yet — flow is quiet.";

  if (valid.length && totalW > 0) {
    const wAvg =
      valid.reduce((a, [, [k, v]]) => a + conv(k) * Math.abs(v), 0) / totalW;
    focusStrike = Math.round(wAvg / step) * step;
    const off = wAvg - spot;
    if (Math.abs(off) <= Math.max(step * 1.25, spot * 0.0008)) {
      signal = "PIN";
      headline = `Fresh gamma concentrating AT spot — price tacks to ${fmtLevel(
        focusStrike
      )}.`;
    } else if (off > 0) {
      signal = "ABOVE";
      headline = `Fresh gamma building ABOVE spot near ${fmtLevel(
        focusStrike
      )} — don't short the wall.`;
    } else {
      signal = "BELOW";
      headline = `Fresh gamma building BELOW spot near ${fmtLevel(
        focusStrike
      )} — don't chase longs into it.`;
    }
  }

  const scenario: ScenarioId =
    signal === "ABOVE" && state !== "NEGATIVE"
      ? "breakout"
      : state === "POSITIVE"
      ? "positive"
      : state === "NEGATIVE"
      ? "negative"
      : "neutral";

  return {
    regime,
    walls,
    flow: { signal, focusStrike, headline, rows },
    scenario,
  };
}

export function fmtLevel(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export interface PlainSummary {
  tone: "calm" | "fast" | "wait";
  headline: string;
  action: string;
  points: string[];
}

/** Layman-friendly read-out of the whole model, using the live numbers. */
export function buildPlainSummary(m: MonitorModel): PlainSummary {
  const { regime, walls, flow } = m;
  const spot = regime.spot;
  const dist = Math.abs(regime.delta);
  const dir = regime.delta >= 0 ? "above" : "below";

  const above = walls.filter((w) => w.strike > spot);
  const below = walls.filter((w) => w.strike < spot);
  // Nearest supportive (positive) wall each side; fall back to any wall
  const ceil =
    [...above].filter((w) => w.net > 0).sort((a, b) => a.strike - b.strike)[0] ??
    [...above].sort((a, b) => a.strike - b.strike)[0];
  const floor =
    [...below].filter((w) => w.net > 0).sort((a, b) => b.strike - a.strike)[0] ??
    [...below].sort((a, b) => b.strike - a.strike)[0];

  const points: string[] = [
    `Price ${fmtLevel(spot)} is ${fmtLevel(dist)} points ${dir} the flip line (${fmtLevel(
      regime.zeroGamma
    )}).`,
  ];
  if (ceil)
    points.push(
      `Nearest level above: ${fmtLevel(ceil.strike)} (${fmtLevel(
        ceil.strike - spot
      )} points up) — ${
        ceil.net > 0
          ? "a ceiling, price often stalls there."
          : "a fast zone, price may slice through it."
      }`
    );
  if (floor)
    points.push(
      `Nearest level below: ${fmtLevel(floor.strike)} (${fmtLevel(
        spot - floor.strike
      )} points down) — ${
        floor.net > 0
          ? "a floor, price often bounces there."
          : "a fast zone, price may fall through it."
      }`
    );
  points.push(flow.headline);

  if (regime.state === "POSITIVE")
    return {
      tone: "calm",
      headline: "Calm market — price tends to stay in a range.",
      action:
        "Plan: lean toward selling near the ceiling and buying near the floor. Take profits quickly.",
      points,
    };
  if (regime.state === "NEGATIVE")
    return {
      tone: "fast",
      headline: "Fast market — moves can run further than usual.",
      action:
        "Plan: go with the direction price is moving. Don't try to catch every bounce.",
      points,
    };
  return {
    tone: "wait",
    headline: "Undecided — price is sitting on the flip line.",
    action: "Plan: wait. Let price move clearly away from the flip line first.",
    points,
  };
}

export const FLOW_MEANING: Record<FlowSignal, string> = {
  PIN: "Price is being pulled toward one level, like a magnet.",
  ABOVE: "New interest is forming above price — it can act as a target.",
  BELOW: "New interest is forming below price — it can act as a barrier.",
  QUIET: "Nothing much is changing right now.",
};
