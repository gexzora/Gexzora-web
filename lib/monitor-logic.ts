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
  { bias: string; favor: string; avoid: string; targets: string }
> = {
  POSITIVE: {
    bias: "Mean-reverting / range-bound.",
    favor: "Fades only at the strongest walls; scalps toward the nearest magnet.",
    avoid: "Chasing breakouts; fading mid-structure.",
    targets: "Exit into the next strong wall (1:1–1:2).",
  },
  NEGATIVE: {
    bias: "Trending / directional.",
    favor: "Continuation with the trend; pullback entries via orderflow.",
    avoid: "Counter-trend fades / mean-reversion.",
    targets: "Partial 1:2, trail to the next strong wall.",
  },
  NEUTRAL: {
    bias: "No regime edge — wait.",
    favor: "Standing aside until spot leaves the zero-gamma zone.",
    avoid: "Initiating on a GEX thesis — there isn't one.",
    targets: "n/a — no GEX-driven trade.",
  },
};

export function buildPlaybook(
  m: MonitorModel,
  opts: { feedLive: boolean }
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
  const sizing =
    sizingTone === "flat"
      ? "Flat / 50% max"
      : sizingTone === "full"
      ? "Full size."
      : sizingTone === "moderate"
      ? "~70% (moderate conviction)."
      : "50% or flat (low conviction).";

  const warnings: PlaybookWarning[] = [];
  const spot = regime.spot;

  if (!opts.feedLive)
    warnings.push({
      level: "skip",
      text: "Stale data — outside RTH or the feed is not live. Treat levels as indicative only.",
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
      text: `Max-change GEX is building ABOVE spot (upward pull) — avoid shorts beneath it.`,
    });
  if (flow.signal === "BELOW")
    warnings.push({
      level: "caution",
      text: `Max-change GEX is building BELOW spot (downward pull) — avoid longs above it.`,
    });

  return {
    bias: row.bias,
    favor: row.favor,
    avoid: row.avoid,
    targets: row.targets,
    sizing,
    sizingTone,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Desk Note — the AI's only input. Rule-engine state, nothing else.
// ---------------------------------------------------------------------------

export interface DeskSnapshot {
  symbol: string;
  regime: RegimeState;
  conviction: Conviction;
  spot: number;
  zeroGamma: number;
  deltaPts: number;
  flow: FlowSignal;
  flowFocus: number | null;
  scenario: ScenarioId;
  liveFeed: boolean;
  skips: string[];
  cautions: string[];
  headline: string;
}

export function buildDeskSnapshot(
  m: MonitorModel,
  pb: Playbook,
  symbol: string,
  liveFeed: boolean
): DeskSnapshot {
  const { regime, flow } = m;
  const skips = pb.warnings.filter((w) => w.level === "skip").map((w) => w.text);
  const cautions = pb.warnings
    .filter((w) => w.level === "caution")
    .map((w) => w.text);

  const snap: DeskSnapshot = {
    symbol,
    regime: regime.state,
    conviction: regime.conviction,
    spot: regime.spot,
    zeroGamma: regime.zeroGamma,
    deltaPts: regime.delta,
    flow: flow.signal,
    flowFocus: flow.focusStrike,
    scenario: m.scenario,
    liveFeed,
    skips,
    cautions,
    headline: "",
  };
  snap.headline = deskHeadline(snap);
  return snap;
}

/** Deterministic one-liner — used when there is no edge and nothing changed, or as AI fallback. */
export function deskHeadline(s: DeskSnapshot): string {
  if (s.skips.length)
    return `${s.symbol}: skip trigger firing — the GEX thesis is void for now.`;
  if (s.regime === "NEUTRAL")
    return `${s.symbol} is sitting on the zero-gamma flip at ${fmtLevel(
      s.zeroGamma
    )} — no GEX edge, wait.`;
  const flowTxt =
    s.flow === "QUIET"
      ? "flow is quiet"
      : `flow reads ${FLOW_STYLE_LABEL[s.flow]}${
          s.flowFocus ? ` near ${fmtLevel(s.flowFocus)}` : ""
        }`;
  return `${s.symbol} ${s.regime.toLowerCase()} gamma, ${s.conviction.toLowerCase()} conviction; ${flowTxt}.`;
}

const FLOW_STYLE_LABEL: Record<FlowSignal, string> = {
  PIN: "PIN",
  ABOVE: "BUILD ABOVE",
  BELOW: "BUILD BELOW",
  QUIET: "QUIET",
};

/** Human-readable list of what changed between two snapshots. */
export function diffDeskSnapshots(prev: DeskSnapshot, cur: DeskSnapshot): string[] {
  const out: string[] = [];
  if (prev.regime !== cur.regime)
    out.push(`regime moved from ${prev.regime} to ${cur.regime}`);
  if (prev.conviction !== cur.conviction)
    out.push(`conviction moved from ${prev.conviction} to ${cur.conviction}`);
  if (prev.flow !== cur.flow)
    out.push(`flow moved from ${prev.flow} to ${cur.flow}`);
  if (prev.flowFocus !== cur.flowFocus && cur.flowFocus)
    out.push(`flow focus moved to ${fmtLevel(cur.flowFocus)}`);
  if (prev.skips.length !== cur.skips.length)
    out.push(
      cur.skips.length
        ? "a skip trigger started firing"
        : "skip triggers cleared"
    );
  if (prev.liveFeed !== cur.liveFeed)
    out.push(cur.liveFeed ? "feed is live again" : "feed went stale");
  return out;
}
