export type DataSourceMode = "AUTO" | "LIVE" | "DEMO";
export type GexPackage = "classic" | "state" | "orderflow";
export type GexCategory = "zero" | "one" | "full";

export interface StrikeData {
  strike: number;
  callGexVol: number;
  putGexVol: number;
  netGexVol: number;
  callGexOi: number;
  putGexOi: number;
  netGexOi: number;
  priors?: number[];
  dex: number;
  vanna: number;
  charm: number;
}

export interface MajorLevels {
  zeroGamma: number;
  majorPosVol: number;
  majorNegVol: number;
  majorPosOi: number;
  majorNegOi: number;
  callWall: number;
  putWall: number;
}

export interface MaxChangeSnapshot {
  current: [number, number];
  one: [number, number];
  five: [number, number];
  ten: [number, number];
  fifteen: [number, number];
  thirty: [number, number];
}

export interface IntradayFlowPoint {
  timeLabel: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  spot: number;
  volume: number;
  netGexVol: number;
  netGexOi: number;
  tidePressure: number;
  gexFlowDelta: number;
  dexFlow: number;
  aggDex: number;
  vannaFlow: number;
  charmFlow: number;
}

export interface FuturesConversion {
  pair: string;
  futuresSymbol: string;
  contract?: string;
  multiplier: number;
  additive: number;
  basis: number;
  futuresSpot: number;
  futuresZeroGamma: number;
  futuresCallWall: number;
  futuresPutWall: number;
  /** Unix seconds when the conversion formula (multiplier/additive) was last refreshed */
  convUpdatedAt?: number;
}

export interface GexTerminalPayload {
  source: "LIVE_GEXBOT" | "DEMO_SIMULATED";
  fallbackReason?: string;
  timestamp: number;
  cachedAt: number;
  cacheHit: boolean;
  ticker: string;
  package: GexPackage;
  category: GexCategory;
  spot: number;
  sumGexVol: number;
  sumGexOi: number;
  majors: MajorLevels;
  maxChange: MaxChangeSnapshot;
  strikes: StrikeData[];
  intradayFlow: IntradayFlowPoint[];
  futures?: FuturesConversion;
  regime: "POSITIVE_GAMMA" | "NEGATIVE_GAMMA" | "NEUTRAL_FLIP";
  aiSummary: string;
}

export interface TickerConfig {
  symbol: string;
  name: string;
  category: "Indices" | "ETFs" | "Mag 7" | "Futures Proxy";
  enabled: boolean;
  featured: boolean;
  futuresPair?: string;
  defaultStrikeRangePct: number;
}

export interface PlanConfig {
  id: string;
  name: string;
  priceMonthly: number;
  delaySeconds: number;
  maxConcurrentSessions: number;
  allowedMetrics: string[];
  allowedTickers: string[] | ["*"];
}

export interface FeatureFlags {
  classicGex: boolean;
  stateGex: boolean;
  dex: boolean;
  vanna: boolean;
  charm: boolean;
  maxChange: boolean;
  intradayFlow: boolean;
  futuresConversion: boolean;
  aiSummary: boolean;
  alerts: boolean;
  nt8Indicator: boolean;
  atasIndicator: boolean;
  orderflowSuite: boolean;
}

export interface IndicatorReleaseConfig {
  nt8Version: string;
  atasVersion: string;
  nt8DownloadUrl: string;
  atasDownloadUrl: string;
}

export interface AdminConfig {
  gexbotApiKey: string;
  gexbotBaseUrl: string;
  dataMode: DataSourceMode;
  fallbackToDemoOnError: boolean;
  cacheTtlSeconds: number;
  rthPollSeconds: number;
  ethPollSeconds: number;
  maintenanceMode: boolean;
  announcementBanner: {
    enabled: boolean;
    text: string;
    severity: "info" | "warning" | "critical";
  };
  features: FeatureFlags;
  indicators?: IndicatorReleaseConfig;
  guestPlanId?: string;
  tickers: TickerConfig[];
  plans: PlanConfig[];
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  authUserId?: string;
  email: string;
  name: string;
  role?: "USER" | "ADMIN";
  planId: string;
  status: "ACTIVE" | "SUSPENDED";
  activeSessions: number;
  sessionIds?: string[];
  passwordHash?: string;
  stripeCustomerId?: string;
  discordWebhookUrl?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  lastActiveAt: string;
}

export interface AlertRule {
  id: string;
  userId: string;
  ticker: string;
  targetPrice: number;
  condition: "NEAR" | "ABOVE" | "BELOW";
  channel: "WEB" | "DISCORD" | "TELEGRAM";
  discordWebhookUrl?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  triggered: boolean;
  triggeredAt?: string;
  createdAt: string;
}

export interface HistorySnapshot {
  timestamp: number;
  timeLabel: string;
  dateLabel: string;
  ticker: string;
  spot: number;
  zeroGamma: number;
  callWall: number;
  putWall: number;
  sumGexVol: number;
  sumGexOi: number;
  source: "LIVE_GEXBOT" | "DEMO_SIMULATED";
  /** Compact strike ladder at this tick: [strike, netGexVol, netGexOi] */
  strikes?: [number, number, number][];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface UpstreamHealth {
  configuredKeyPresent: boolean;
  lastModeUsed: "LIVE_GEXBOT" | "DEMO_SIMULATED";
  lastUpstreamStatus: number | null;
  lastUpstreamLatencyMs: number | null;
  lastError: string | null;
  totalLiveCalls: number;
  totalCacheHits: number;
  totalDemoCalls: number;
  total429Errors: number;
}
