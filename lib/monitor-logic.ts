import type { GexTerminalPayload, StrikeData } from "./types";

export type RegimeState = "POSITIVE" | "NEGATIVE" | "NEUTRAL";
export type Conviction = "HIGH" | "MEDIUM" | "LOW";
export type FlowSignal = "PIN" | "ABOVE" | "BELOW" | "DRAIN" | "QUIET";

/** Every number the page uses to label a reading, shown to the user in "How this is calculated". */
export const RULES = {
  neutralPct: 0.001,
  mediumPct: 0.0015,
  highPct: 0.004,
  wallRangePct: 0.03,
  maxWalls: 8,
} as const;
export type ScenarioId = "positive" | "negative" | "neutral" | "breakout";

export interface MonitorRegime {
  /** distance from the flip line as a fraction of price (always >= 0) */
  deltaPct: number;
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
  /** which gamma column the walls were ranked by */
  wallBasis: "volume" | "open interest";
  strikeCount: number;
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
  maxWalls: number = RULES.maxWalls
): MonitorModel {
  const spot = conv(payload.spot);
  const zeroGamma = conv(payload.majors.zeroGamma);
  const delta = spot - zeroGamma;
  const pct = spot > 0 ? Math.abs(delta) / spot : 0;

  const state: RegimeState =
    pct < RULES.neutralPct ? "NEUTRAL" : delta > 0 ? "POSITIVE" : "NEGATIVE";
  const conviction: Conviction =
    pct >= RULES.highPct ? "HIGH" : pct >= RULES.mediumPct ? "MEDIUM" : "LOW";

  const regime: MonitorRegime = {
    deltaPct: pct,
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
    (s) => Math.abs(s.strike - payload.spot) <= payload.spot * RULES.wallRangePct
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

  const rawStep = strikeStep(payload.strikes);
  // Each lookback gives the strike with the biggest change in net gamma, signed.
  const rising = valid.filter((r) => r[1][1] > 0);
  const falling = valid.filter((r) => r[1][1] < 0);
  const sumAbs = (list: typeof valid) =>
    list.reduce((a, r) => a + Math.abs(r[1][1]), 0);
  const avgStrike = (list: typeof valid) =>
    list.reduce((a, r) => a + r[1][0] * Math.abs(r[1][1]), 0) / sumAbs(list);
  const risingW = sumAbs(rising);
  const fallingW = sumAbs(falling);

  let signal: FlowSignal = "QUIET";
  let focusStrike: number | null = null;
  let headline = "No meaningful change in gamma over the last 30 minutes.";

  if (risingW > 0 && risingW >= fallingW) {
    const rawAvg = avgStrike(rising);
    focusStrike = conv(Math.round(rawAvg / rawStep) * rawStep);
    const off = conv(rawAvg) - spot;
    const convStep = rawStep * Math.abs(conv(1) - conv(0) || 1);
    if (Math.abs(off) <= Math.max(convStep * 1.25, spot * 0.0008)) {
      signal = "PIN";
      headline = `Gamma is rising right at price — price tends to get pulled toward ${fmtLevel(focusStrike)}.`;
    } else if (off > 0) {
      signal = "ABOVE";
      headline = `Gamma is rising above price near ${fmtLevel(focusStrike)} — a stronger ceiling or magnet is forming there.`;
    } else {
      signal = "BELOW";
      headline = `Gamma is rising below price near ${fmtLevel(focusStrike)} — a stronger floor is forming there.`;
    }
  } else if (fallingW > 0) {
    const rawAvg = avgStrike(falling);
    focusStrike = conv(Math.round(rawAvg / rawStep) * rawStep);
    signal = "DRAIN";
    headline = `Gamma is falling near ${fmtLevel(focusStrike)} — that level is weakening, so price may move through it more easily.`;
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
    wallBasis: useOi ? "open interest" : "volume",
    strikeCount: payload.strikes.length,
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
      `Nearest strong level above: ${fmtLevel(ceil.strike)} (${fmtLevel(
        ceil.strike - spot
      )} points up) — ${
        ceil.net > 0
          ? "a ceiling, price often stalls there."
          : "a fast zone, price may slice through it."
      }`
    );
  if (floor)
    points.push(
      `Nearest strong level below: ${fmtLevel(floor.strike)} (${fmtLevel(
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
  ABOVE: "A level above price is getting stronger. It can act as a target or a ceiling.",
  BELOW: "A level below price is getting stronger. It can act as a floor.",
  DRAIN: "Levels near this price are losing strength.",
  QUIET: "Nothing much is changing right now.",
};

// ---------------------------------------------------------------------------
// Playbook — deterministic read compressed from the engine state.
// Same inputs → same output. Context only; entries come from orderflow.
// ---------------------------------------------------------------------------

export interface PlaybookWarning {
  level: "skip" | "caution";
  text: string;
}

export interface Playbook {
  bias: string;
  favor: string;
  avoid: string;
  targets: string;
  sizing: string;
  sizingTone: "full" | "moderate" | "low" | "flat";
  warnings: PlaybookWarning[];
}

const PLAYBOOK_ROWS: Record<
  RegimeState,
  { bias: string; favor: string; avoid: string }
> = {
  POSITIVE: {
    bias: "Mean-reverting / range-bound.",
    favor: "Fades only at the strongest walls; scalps toward the nearest magnet.",
    avoid: "Chasing breakouts; fading mid-structure.",
  },
  NEGATIVE: {
    bias: "Trending / directional.",
    favor: "Continuation with the trend; pullback entries via orderflow.",
    avoid: "Counter-trend fades / mean-reversion.",
  },
  NEUTRAL: {
    bias: "No regime edge — wait.",
    favor: "Standing aside until spot leaves the zero-gamma zone.",
    avoid: "Initiating on a GEX thesis — there isn't one.",
  },
};

export function buildPlaybook(
  m: MonitorModel,
  opts: { feedLive: boolean; marketOpen?: boolean }
): Playbook {
  const { regime, walls, flow } = m;
  const row = PLAYBOOK_ROWS[regime.state];

  const sizingTone: Playbook["sizingTone"] =
    regime.state === "NEUTRAL"
      ? "flat"
      : regime.conviction === "HIGH"
      ? "full"
      : regime.conviction === "MEDIUM"
      ? "moderate"
      : "low";
  const away = `${fmtLevel(Math.abs(regime.delta))} pts (${(regime.deltaPct * 100).toFixed(2)}%) from the flip line`;
  const sizing =
    sizingTone === "flat"
      ? "None — price is on the flip line"
      : sizingTone === "full"
      ? `Clear — ${away}`
      : sizingTone === "moderate"
      ? `Moderate — ${away}`
      : `Weak — only ${away}`;

  const wallsAbove = walls.filter((w) => w.strike > regime.spot).sort((a, b) => a.strike - b.strike);
  const wallsBelow = walls.filter((w) => w.strike < regime.spot).sort((a, b) => b.strike - a.strike);
  const up = wallsAbove[0] ? fmtLevel(wallsAbove[0].strike) : "none in range";
  const down = wallsBelow[0] ? fmtLevel(wallsBelow[0].strike) : "none in range";
  const targets =
    regime.state === "POSITIVE"
      ? `Nearest strong levels: ${up} above, ${down} below. Calm markets often move between them.`
      : regime.state === "NEGATIVE"
      ? `Levels price may run toward: ${up} above, ${down} below. Fast markets can move past them.`
      : `No gamma-based target while price sits on the flip line (${fmtLevel(regime.zeroGamma)}).`;

  const warnings: PlaybookWarning[] = [];
  const spot = regime.spot;

  if (!opts.feedLive)
    warnings.push({
      level: "skip",
      text: "Sample data, not live market numbers. Do not rely on these levels.",
    });
  else if (opts.marketOpen === false)
    warnings.push({
      level: "caution",
      text: "The market is closed. These levels come from the last session.",
    });

  if (regime.state === "NEUTRAL")
    warnings.push({
      level: "skip",
      text: `Spot on the zero-gamma flip (${fmtLevel(
        regime.zeroGamma
      )}) — transitioning, no edge. Skip.`,
    });
  else if (regime.conviction === "LOW")
    warnings.push({
      level: "caution",
      text: `Spot only ${fmtLevel(
        Math.abs(regime.delta)
      )} pts from zero gamma — transitioning, low conviction.`,
    });

  // Mid-structure: no strong wall close to spot while positive gamma
  const nearestWall = walls.length
    ? Math.min(...walls.map((w) => Math.abs(w.strike - spot)))
    : Infinity;
  if (
    regime.state === "POSITIVE" &&
    spot > 0 &&
    nearestWall / spot > 0.0015
  )
    warnings.push({
      level: "caution",
      text: "Mid-structure in a positive-gamma regime: no fade edge. A fade here — especially a short into strength — is a counter-trend trade in disguise. Skip.",
    });

  if (flow.signal === "ABOVE")
    warnings.push({
      level: "caution",
      text: `Gamma is rising above price near ${fmtLevel(flow.focusStrike ?? spot)} — a stronger ceiling or magnet is forming. Shorting into it is riskier.`,
    });
  if (flow.signal === "BELOW")
    warnings.push({
      level: "caution",
      text: `Gamma is rising below price near ${fmtLevel(flow.focusStrike ?? spot)} — a stronger floor is forming. Selling into it is riskier.`,
    });

  if (flow.signal === "DRAIN")
    warnings.push({
      level: "caution",
      text: `Gamma is falling near ${fmtLevel(flow.focusStrike ?? spot)} — that level is weakening and may not hold.`,
    });

  return {
    bias: row.bias,
    favor: row.favor,
    avoid: row.avoid,
    targets,
    sizing,
    sizingTone,
    warnings,
  };
}
