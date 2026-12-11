import type {
  StrikeData,
  HistorySnapshot,
  IntradayFlowPoint,
  MajorLevels,
} from "./types";

export interface HistoricalSession {
  points: IntradayFlowPoint[];
  /** Last recorded snapshot inside each candle (aligned with `points`) */
  frames: HistorySnapshot[];
}

/** Collapse recorded 30s ticks into 1-minute OHLC candles for replay. */
export function buildHistoricalSession(
  records: HistorySnapshot[]
): HistoricalSession {
  // Drop stray ticks (e.g. a different data source recorded for the same day)
  const sortedSpots = records.map((r) => r.spot).sort((a, b) => a - b);
  const median = sortedSpots[Math.floor(sortedSpots.length / 2)] ?? 0;
  const clean =
    median > 0
      ? records.filter((r) => Math.abs(r.spot - median) / median <= 0.05)
      : records;

  const buckets = new Map<number, HistorySnapshot[]>();
  for (const r of clean) {
    const key = Math.floor(r.timestamp / 60);
    const arr = buckets.get(key);
    if (arr) arr.push(r);
    else buckets.set(key, [r]);
  }

  const points: IntradayFlowPoint[] = [];
  const frames: HistorySnapshot[] = [];
  for (const key of [...buckets.keys()].sort((a, b) => a - b)) {
    const rows = buckets.get(key)!;
    const first = rows[0];
    const last = rows[rows.length - 1];
    const spots = rows.map((r) => r.spot);
    points.push({
      timeLabel: last.timeLabel,
      timestamp: key * 60,
      open: first.spot,
      high: Math.max(...spots),
      low: Math.min(...spots),
      close: last.spot,
      spot: last.spot,
      volume: 0,
      netGexVol: last.sumGexVol,
      netGexOi: last.sumGexOi,
      tidePressure: 0,
      gexFlowDelta: 0,
      dexFlow: 0,
      aggDex: 0,
      vannaFlow: 0,
      charmFlow: 0,
    });
    frames.push(last);
  }
  return { points, frames };
}

export function majorsFromSnapshot(s: HistorySnapshot): MajorLevels {
  return {
    zeroGamma: s.zeroGamma,
    majorPosVol: s.callWall,
    majorNegVol: s.putWall,
    majorPosOi: s.callWall,
    majorNegOi: s.putWall,
    callWall: s.callWall,
    putWall: s.putWall,
  };
}

/** Rebuild a strike ladder from a recorded tick (older ticks have none). */
export function strikesFromSnapshot(s: HistorySnapshot): StrikeData[] {
  return (s.strikes ?? []).map(([strike, vol, oi]) => ({
    strike,
    callGexVol: Math.max(0, vol),
    putGexVol: Math.min(0, vol),
    netGexVol: vol,
    callGexOi: Math.max(0, oi),
    putGexOi: Math.min(0, oi),
    netGexOi: oi,
    dex: 0,
    vanna: 0,
    charm: 0,
  }));
}
