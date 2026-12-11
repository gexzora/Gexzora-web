import type {
  FuturesConversion,
  GexCategory,
  GexPackage,
  GexTerminalPayload,
  IntradayFlowPoint,
  MaxChangeSnapshot,
  StrikeData,
} from "./types";

interface TickerBaseline {
  baseSpot: number;
  step: number;
  scale: number;
  futuresPair?: {
    pair: string;
    futuresSymbol: string;
    contract: string;
    multiplier: number;
    basis: number;
  };
}

const TICKER_BASELINES: Record<string, TickerBaseline> = {
  SPX: {
    baseSpot: 7170.0,
    step: 5,
    scale: 1_000_000,
    futuresPair: {
      pair: "ES_SPX",
      futuresSymbol: "ES",
      contract: "ESZ6",
      multiplier: 1,
      basis: 5.01,
    },
  },
  SPY: {
    baseSpot: 603.4,
    step: 1,
    scale: 450_000,
    futuresPair: {
      pair: "ES_SPY",
      futuresSymbol: "ES",
      contract: "ESZ6",
      multiplier: 9.5358,
      basis: 347.33,
    },
  },
  QQQ: {
    baseSpot: 642.35,
    step: 1,
    scale: 320_000,
    futuresPair: {
      pair: "NQ_QQQ",
      futuresSymbol: "NQ",
      contract: "NQZ6",
      multiplier: 39.7257,
      basis: 890.64,
    },
  },
  NDX: {
    baseSpot: 26380,
    step: 25,
    scale: 850_000,
    futuresPair: {
      pair: "NQ_NDX",
      futuresSymbol: "NQ",
      contract: "NQZ6",
      multiplier: 1,
      basis: 23.24,
    },
  },
  IWM: { baseSpot: 236.5, step: 1, scale: 180_000 },
  NVDA: { baseSpot: 141.2, step: 1, scale: 290_000 },
  TSLA: { baseSpot: 382.4, step: 2.5, scale: 260_000 },
  AAPL: { baseSpot: 243.8, step: 2.5, scale: 210_000 },
};

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generateDemoGexPayload(
  ticker: string,
  pkg: GexPackage,
  category: GexCategory,
  fallbackReason?: string
): GexTerminalPayload {
  const upper = ticker.toUpperCase();
  const base = TICKER_BASELINES[upper] || {
    baseSpot: 150,
    step: 2.5,
    scale: 150_000,
  };

  // Time bucket shifts gently every 3 seconds so live polling visibly ticks
  const nowSec = Math.floor(Date.now() / 1000);
  const tickBucket = Math.floor(nowSec / 3);
  const categoryMultiplier =
    category === "zero" ? 1.0 : category === "one" ? 1.45 : 2.15;
  const pkgMultiplier =
    pkg === "state" ? 0.88 : pkg === "orderflow" ? 1.12 : 1.0;

  // Deterministic gentle intraday wave around baseSpot
  const spotWave =
    Math.sin(tickBucket * 0.14 + upper.charCodeAt(0)) * base.step * 0.45 +
    (seededNoise(tickBucket + upper.length) - 0.5) * base.step * 0.18;
  const spot = Number((base.baseSpot + spotWave).toFixed(2));

  const centerStrike = Math.round(spot / base.step) * base.step;
  const numStrikesEachSide = 14;
  const strikes: StrikeData[] = [];

  let sumGexVol = 0;
  let sumGexOi = 0;

  let maxCallVolStrike = centerStrike + base.step * 4;
  let maxCallVolVal = -Infinity;
  let maxPutVolStrike = centerStrike - base.step * 4;
  let maxPutVolAbs = -Infinity;

  let maxCallOiStrike = centerStrike + base.step * 5;
  let maxCallOiVal = -Infinity;
  let maxPutOiStrike = centerStrike - base.step * 5;
  let maxPutOiAbs = -Infinity;

  for (let i = -numStrikesEachSide; i <= numStrikesEachSide; i++) {
    const strike = Number((centerStrike + i * base.step).toFixed(2));
    const dist = i; // positive = above spot, negative = below spot

    const n1 = seededNoise(strike * 1.3 + tickBucket * 0.05);
    const n2 = seededNoise(strike * 2.7 + tickBucket * 0.03);

    // Calls concentrate ATM and slightly OTM upside (i >= 0)
    const callBell = Math.exp(-Math.pow((dist - 2.5) / 5.2, 2));
    const roundStrikeBoost =
      strike % (base.step * 5) === 0 ? 1.65 : strike % (base.step * 2) === 0 ? 1.2 : 1.0;

    // Puts concentrate ATM and downside (i <= 0)
    const putBell = Math.exp(-Math.pow((dist + 2.8) / 5.4, 2));

    const callGexVol = Math.round(
      base.scale *
        categoryMultiplier *
        pkgMultiplier *
        roundStrikeBoost *
        (0.25 + callBell * 1.45) *
        (0.75 + n1 * 0.55)
    );

    const putGexVol = -Math.round(
      base.scale *
        categoryMultiplier *
        pkgMultiplier *
        roundStrikeBoost *
        (0.22 + putBell * 1.35) *
        (0.75 + n2 * 0.55)
    );

    const netGexVol = callGexVol + putGexVol;

    const callGexOi = Math.round(callGexVol * (2.1 + n1 * 0.7));
    const putGexOi = Math.round(putGexVol * (2.25 + n2 * 0.7));
    const netGexOi = callGexOi + putGexOi;

    // DEX, Vanna, Charm approximations per strike
    const dex = Math.round(
      (callGexVol * 0.42 - Math.abs(putGexVol) * 0.38) * (1 + dist * 0.04)
    );
    const vanna = Math.round(
      (dist >= 0 ? 1 : -1) *
        Math.exp(-Math.pow(dist / 6, 2)) *
        base.scale *
        0.35 *
        (0.7 + n1 * 0.6)
    );
    const charm = Math.round(
      Math.exp(-Math.pow((dist - 0.5) / 4.5, 2)) *
        base.scale *
        0.28 *
        (dist >= -1 ? 1 : -1)
    );

    if (callGexVol > maxCallVolVal) {
      maxCallVolVal = callGexVol;
      maxCallVolStrike = strike;
    }
    if (Math.abs(putGexVol) > maxPutVolAbs) {
      maxPutVolAbs = Math.abs(putGexVol);
      maxPutVolStrike = strike;
    }
    if (callGexOi > maxCallOiVal) {
      maxCallOiVal = callGexOi;
      maxCallOiStrike = strike;
    }
    if (Math.abs(putGexOi) > maxPutOiAbs) {
      maxPutOiAbs = Math.abs(putGexOi);
      maxPutOiStrike = strike;
    }

    sumGexVol += netGexVol;
    sumGexOi += netGexOi;

    const priors = [0.95, 0.89, 0.83, 0.77, 0.7].map((f, pIdx) =>
      Math.round(netGexVol * (f + (seededNoise(strike + pIdx * 7) - 0.5) * 0.14))
    );

    strikes.push({
      strike,
      callGexVol,
      putGexVol,
      netGexVol,
      callGexOi,
      putGexOi,
      netGexOi,
      priors,
      dex,
      vanna,
      charm,
    });
  }

  // Zero gamma sits near the crossover between net negative and net positive strikes
  let zeroGamma = Number((centerStrike - base.step * 0.8).toFixed(2));
  for (let i = 1; i < strikes.length; i++) {
    if (strikes[i - 1].netGexVol < 0 && strikes[i].netGexVol >= 0) {
      zeroGamma = Number(
        ((strikes[i - 1].strike + strikes[i].strike) / 2).toFixed(2)
      );
      break;
    }
  }

  const maxChange: MaxChangeSnapshot = {
    current: [
      centerStrike + base.step,
      Math.round((seededNoise(tickBucket + 1) - 0.35) * base.scale * 0.18),
    ],
    one: [
      centerStrike,
      Math.round((seededNoise(tickBucket + 2) - 0.4) * base.scale * 0.32),
    ],
    five: [
      maxCallVolStrike,
      Math.round((seededNoise(tickBucket + 3) - 0.3) * base.scale * 0.68),
    ],
    ten: [
      centerStrike - base.step,
      Math.round((seededNoise(tickBucket + 4) - 0.45) * base.scale * 0.95),
    ],
    fifteen: [
      maxCallVolStrike,
      Math.round((seededNoise(tickBucket + 5) - 0.25) * base.scale * 1.35),
    ],
    thirty: [
      maxPutVolStrike,
      Math.round((seededNoise(tickBucket + 6) - 0.5) * base.scale * 1.95),
    ],
  };

  // Build 42 intraday OHLC candles anchored to ET regular session (9:30 am - 3:39 pm ET)
  const intradayFlow: IntradayFlowPoint[] = [];
  const startMinutes = 9 * 60 + 30;
  // Normalize epoch timestamps to match a clean 6.5h session ending near nowSec
  const sessionAnchorOpenSec = nowSec - 41 * 540;
  let runningSpot = base.baseSpot - base.step * 1.4;
  let runningNetGex = sumGexVol * 0.45;
  let runningAggDex = base.scale * 0.6;

  for (let i = 0; i < 42; i++) {
    const mins = startMinutes + i * 9;
    const h24 = Math.floor(mins / 60);
    const mm = String(mins % 60).padStart(2, "0");
    const ampm = h24 >= 12 ? "pm" : "am";
    const h12 = h24 > 12 ? h24 - 12 : h24 === 0 ? 12 : h24;
    const etLabel = `${h12}:${mm} ${ampm}`;
    const n1 = seededNoise(i * 3.1 + upper.charCodeAt(0) + Math.floor(tickBucket / 5));
    const n2 = seededNoise(i * 5.7 + upper.charCodeAt(0) + Math.floor(tickBucket / 3));
    const n3 = seededNoise(i * 7.3 + upper.charCodeAt(0) + tickBucket);

    const open = Number(runningSpot.toFixed(2));
    const close =
      i === 41
        ? spot
        : Number((open + (n1 - 0.46) * base.step * 0.72).toFixed(2));
    const wickUp = Math.abs(n2) * base.step * 0.38;
    const wickDn = Math.abs(n3) * base.step * 0.38;
    const high = Number((Math.max(open, close) + wickUp).toFixed(2));
    const low = Number((Math.min(open, close) - wickDn).toFixed(2));

    const prevNetGex = runningNetGex;
    runningSpot = close;
    runningNetGex =
      i === 41
        ? sumGexVol
        : Math.round(runningNetGex + (n1 - 0.44) * base.scale * 0.52);

    const gexFlowDelta = Math.round(runningNetGex - prevNetGex);
    const dexFlow = Math.round((n2 - 0.47) * base.scale * 0.48);
    runningAggDex = Math.round(runningAggDex + dexFlow);
    const vannaFlow = Math.round((n3 - 0.48) * base.scale * 0.25);
    const charmFlow = Math.round((0.52 - n1) * base.scale * 0.18);

    intradayFlow.push({
      timeLabel: etLabel,
      timestamp: sessionAnchorOpenSec + i * 540,
      open,
      high,
      low,
      close,
      spot: close,
      volume: Math.round(1200 + n2 * 4800),
      netGexVol: runningNetGex,
      netGexOi: Math.round(runningNetGex * 2.15),
      tidePressure: Math.round((n1 - 0.45) * 100),
      gexFlowDelta,
      dexFlow,
      aggDex: runningAggDex,
      vannaFlow,
      charmFlow,
    });
  }

  let futures: FuturesConversion | undefined;
  if (base.futuresPair) {
    const { pair, futuresSymbol, contract, multiplier, basis } = base.futuresPair;
    const conv = (p: number) => Number((p * multiplier + basis).toFixed(2));
    futures = {
      pair,
      futuresSymbol,
      contract,
      multiplier,
      additive: basis,
      basis,
      futuresSpot: conv(spot),
      futuresZeroGamma: conv(zeroGamma),
      futuresCallWall: conv(maxCallVolStrike),
      futuresPutWall: conv(maxPutVolStrike),
      convUpdatedAt: nowSec,
    };
  }

  const distFromFlip = spot - zeroGamma;
  const regime =
    Math.abs(distFromFlip) <= base.step * 0.5
      ? "NEUTRAL_FLIP"
      : distFromFlip > 0
      ? "POSITIVE_GAMMA"
      : "NEGATIVE_GAMMA";

  const regimeText =
    regime === "POSITIVE_GAMMA"
      ? `Spot (${spot}) is trading ABOVE Zero Gamma (${zeroGamma}), placing dealers in long-gamma territory where dips tend to be bought and rallies sold (volatility dampening). Call Wall sits at ${maxCallVolStrike}.`
      : regime === "NEGATIVE_GAMMA"
      ? `Spot (${spot}) is trading BELOW Zero Gamma (${zeroGamma}), placing dealers in short-gamma territory where directional moves tend to accelerate. Watch Put Wall support at ${maxPutVolStrike}.`
      : `Spot (${spot}) is pinned right on the Zero Gamma flip (${zeroGamma}). Expect heightened intraday inflection sensitivity around ${maxCallVolStrike} / ${maxPutVolStrike}.`;

  return {
    source: "DEMO_SIMULATED",
    fallbackReason,
    timestamp: nowSec,
    cachedAt: Date.now(),
    cacheHit: false,
    ticker: upper,
    package: pkg,
    category,
    spot,
    sumGexVol,
    sumGexOi,
    majors: {
      zeroGamma,
      majorPosVol: maxCallVolStrike,
      majorNegVol: maxPutVolStrike,
      majorPosOi: maxCallOiStrike,
      majorNegOi: maxPutOiStrike,
      callWall: maxCallVolStrike,
      putWall: maxPutVolStrike,
    },
    maxChange,
    strikes,
    intradayFlow,
    futures,
    regime,
    aiSummary: regimeText,
  };
}
