export type IndicatorCategorySlug =
  | "atas"
  | "ninjatrader-8"
  | "tradingview"
  | "strategies";

export interface IndicatorCategoryMeta {
  slug: IndicatorCategorySlug;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  platformBadge: string;
}

export interface IndicatorProduct {
  slug: string;
  category: IndicatorCategorySlug;
  name: string;
  platformLabel: string;
  tagline: string;
  overview: string;
  statusLabel: string;
  pricingPlaceholder: string;
  subscriptionNote: string;
  screenshots: { title: string; caption: string }[];
  videoPlaceholder: { title: string; durationLabel: string; note: string };
  keyFeatures: string[];
  technicalSpecs: { label: string; value: string }[];
  compatibility: string[];
  supportedMarkets: string[];
  installationSteps: string[];
  ctaLabel: string;
  ctaHref: string;
}

export const INDICATOR_CATEGORIES: IndicatorCategoryMeta[] = [
  {
    slug: "atas",
    name: "ATAS",
    shortLabel: "ATAS",
    tagline: "Native C# orderflow & gamma modules for ATAS",
    description:
      "Dedicated ATAS indicators built for footprint analysis, big-trade detection, liquidity heatmaps, and options gamma level overlays.",
    platformBadge: "ATAS Platform",
  },
  {
    slug: "ninjatrader-8",
    name: "NinjaTrader 8",
    shortLabel: "NinjaTrader 8",
    tagline: "Compiled NinjaScript add-ons for NinjaTrader 8",
    description:
      "High-performance NT8 indicators for futures traders combining dealer gamma walls, footprint imbalance, volume profile, and market profile.",
    platformBadge: "NinjaTrader 8",
  },
  {
    slug: "tradingview",
    name: "TradingView",
    shortLabel: "TradingView",
    tagline: "Pine Script indicators & session overlays",
    description:
      "Invite-only TradingView indicators for plotting key gamma levels, session flip zones, and intraday flow structure across index and equity charts.",
    platformBadge: "TradingView",
  },
  {
    slug: "strategies",
    name: "Strategies & Algorithms",
    shortLabel: "Strategies & Algorithms",
    tagline: "Automated execution systems & rule-based algorithms",
    description:
      "Structured algorithmic trading systems and execution frameworks designed around dealer positioning regimes and key structural levels.",
    platformBadge: "Algorithmic Systems",
  },
];

export const INDICATOR_PRODUCTS: IndicatorProduct[] = [
  {
    slug: "dealer-walls-overlay",
    category: "atas",
    name: "GEXZORA Dealer Walls (ATAS)",
    platformLabel: "ATAS",
    tagline: "Key Call Ceiling, Put Floor, and Zero Flip levels inside ATAS.",
    overview:
      "Plots structural gamma levels directly on ATAS futures and index charts with configurable basis conversion and session refresh.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Subscription tier, seat count, and licensing terms will be linked here.",
    screenshots: [
      {
        title: "Chart Overlay Preview",
        caption: "[Placeholder — Add ATAS Dealer Walls chart screenshot]",
      },
      {
        title: "Indicator Properties Panel",
        caption: "[Placeholder — Add ATAS settings & basis configuration screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "ATAS Dealer Walls Walkthrough",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Plots Call Wall, Put Wall, and Zero Gamma Flip lines on price charts",
      "Supports 0DTE, 1DTE, and Full Chain expiration scopes",
      "Configurable spot-to-futures basis conversion (e.g., SPX to ES, NDX to NQ)",
      "Customizable line styles, labels, and alert thresholds",
    ],
    technicalSpecs: [
      { label: "Platform", value: "ATAS (64-bit Desktop)" },
      { label: "Format", value: "Compiled .dll Assembly" },
      { label: "Data Sync", value: "GEXZORA Feed Endpoint" },
      { label: "Refresh Cadence", value: "[Configurable — e.g. 1s / 5s]" },
    ],
    compatibility: [
      "ATAS v6+ (Windows 10 / 11)",
      "Compatible with Footprint, Candlestick, and Range charts",
    ],
    supportedMarkets: [
      "Equity Index Futures (ES, NQ, RTY, YM)",
      "Spot & ETF Symbols (SPX, SPY, QQQ, IWM)",
    ],
    installationSteps: [
      "Download the compiled .dll package from your account portal.",
      "Copy the assembly into your ATAS Indicators directory.",
      "Restart ATAS and add GEXZORA Dealer Walls from the Indicator Manager.",
      "Enter your GEXZORA account credentials or feed key in indicator settings.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=pro",
  },
  {
    slug: "orderflow-footprint-suite",
    category: "atas",
    name: "Orderflow Footprint & Big Trades (ATAS)",
    platformLabel: "ATAS",
    tagline: "Bid/Ask footprint clusters, absorption, and large print detection.",
    overview:
      "Combines institutional footprint visualization, delta imbalance highlighting, and large-lot trade markers inside ATAS.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Subscription tier, seat count, and licensing terms will be linked here.",
    screenshots: [
      {
        title: "Footprint & Imbalance View",
        caption: "[Placeholder — Add ATAS Footprint screenshot]",
      },
      {
        title: "Big Trades & Absorption Markers",
        caption: "[Placeholder — Add Big Trades bubble screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "ATAS Orderflow Footprint Demonstration",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Diagonal bid/ask imbalance detection with configurable ratio",
      "Large-trade print filtering for sweep and block activity",
      "Session Volume Profile & POC alignment",
      "Low-overhead rendering designed for fast market sessions",
    ],
    technicalSpecs: [
      { label: "Platform", value: "ATAS (64-bit Desktop)" },
      { label: "Format", value: "Compiled .dll Assembly" },
      { label: "Feed Requirement", value: "Level 1 / Tick Data (Broker / Rithmic / CQG)" },
      { label: "Version", value: "[Placeholder — Release Version]" },
    ],
    compatibility: [
      "ATAS v6+ (Windows 10 / 11)",
      "Requires tick/historical volume feed in ATAS",
    ],
    supportedMarkets: [
      "CME Equity Index Futures (ES, NQ, YM, RTY)",
      "Commodities & Metals (CL, GC)",
    ],
    installationSteps: [
      "Download the ATAS Orderflow Footprint package.",
      "Place the .dll file inside Documents\\ATAS\\Indicators.",
      "Restart ATAS and apply the indicator to a tick-enabled chart.",
      "Configure imbalance ratio and big-trade size filters per instrument.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=pro",
  },
  {
    slug: "dealer-walls-nt8",
    category: "ninjatrader-8",
    name: "GEXZORA Dealer Walls (NT8)",
    platformLabel: "NinjaTrader 8",
    tagline: "Real-time gamma ceilings, floors, and flip lines for NinjaTrader 8.",
    overview:
      "Native NinjaScript indicator that draws key options gamma walls and flip levels on NT8 futures charts with automatic basis adjustment.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Subscription tier, machine ID licensing, and renewal terms will be linked here.",
    screenshots: [
      {
        title: "NinjaTrader 8 ES Chart Overlay",
        caption: "[Placeholder — Add NT8 Dealer Walls chart screenshot]",
      },
      {
        title: "NT8 Indicator Parameters",
        caption: "[Placeholder — Add NT8 Properties dialog screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "NinjaTrader 8 Setup & Live Chart Demo",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Plots Call Wall, Put Wall, and Zero Gamma Flip directly on NT8 charts",
      "Automatic or manual futures basis offset (ES / NQ / RTY)",
      "Support for 0DTE, 1DTE, and aggregated expirations",
      "Lightweight background polling with non-blocking UI rendering",
    ],
    technicalSpecs: [
      { label: "Platform", value: "NinjaTrader 8 (8.1+)" },
      { label: "Format", value: "Compiled NinjaScript .zip" },
      { label: "Licensing", value: "Account / Machine ID Ready" },
      { label: "Version", value: "[Placeholder — Release Version]" },
    ],
    compatibility: [
      "NinjaTrader 8.1 or newer (Windows)",
      "Works with Minute, Tick, Volume, and Range bars",
    ],
    supportedMarkets: [
      "Futures (ES, NQ, YM, RTY, MES, MNQ)",
      "Equities & Indices (SPX, SPY, QQQ)",
    ],
    installationSteps: [
      "Download the NinjaTrader 8 .zip add-on archive.",
      "In NT8 Control Center, open Tools → Import → NinjaScript Add-On.",
      "Select the downloaded .zip file and confirm import.",
      "Open any chart, press Ctrl+I, and add GEXZORA Dealer Walls.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=pro",
  },
  {
    slug: "liquidity-heatmap-big-trades-nt8",
    category: "ninjatrader-8",
    name: "Liquidity Heatmap & Big Trades (NT8)",
    platformLabel: "NinjaTrader 8",
    tagline: "DOM liquidity depth, Volume Profile, and big-trade markers for NT8.",
    overview:
      "Brings institutional orderflow visibility to NinjaTrader 8 with resting liquidity bands, Market Profile (TPO), and large-lot trade alerts.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Subscription tier, machine ID licensing, and renewal terms will be linked here.",
    screenshots: [
      {
        title: "Liquidity Heatmap + Big Trades",
        caption: "[Placeholder — Add NT8 Heatmap screenshot]",
      },
      {
        title: "Volume & Market Profile (TPO)",
        caption: "[Placeholder — Add NT8 Profile screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "NT8 Liquidity Heatmap & Orderflow Overview",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Historical and real-time resting orderbook liquidity visualization",
      "Customizable Big Trades bubbles with aggressive buy/sell color coding",
      "Composite & session Volume Profile (VAH, VAL, POC)",
      "Market Profile (TPO) letter/block distribution with Initial Balance",
    ],
    technicalSpecs: [
      { label: "Platform", value: "NinjaTrader 8 (8.1+)" },
      { label: "Format", value: "Compiled NinjaScript .zip" },
      { label: "Data Requirement", value: "Level 2 / Market Depth (for Heatmap)" },
      { label: "Version", value: "[Placeholder — Release Version]" },
    ],
    compatibility: [
      "NinjaTrader 8.1+ (Windows 64-bit)",
      "Requires Level 2 depth feed for live heatmap bands",
    ],
    supportedMarkets: [
      "CME Futures (ES, NQ, CL, GC)",
      "Micro Futures (MES, MNQ)",
    ],
    installationSteps: [
      "Download the NinjaScript .zip package.",
      "Import via Tools → Import → NinjaScript Add-On in NinjaTrader 8.",
      "Enable Tick Replay if using historical footprint/profile reconstruction.",
      "Attach the indicator to your chart and adjust depth sensitivity.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=pro",
  },
  {
    slug: "gamma-levels-pine",
    category: "tradingview",
    name: "GEXZORA Gamma Levels (TradingView)",
    platformLabel: "TradingView",
    tagline: "Clean Pine Script overlay for key gamma walls and flip zones.",
    overview:
      "Brings daily Call Wall, Put Wall, and Zero Gamma Flip levels onto TradingView charts across desktop, web, and mobile.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Invite-only TradingView username access terms will be linked here.",
    screenshots: [
      {
        title: "TradingView Chart Layout",
        caption: "[Placeholder — Add TradingView Gamma Levels screenshot]",
      },
      {
        title: "Pine Script Inputs & Alerts",
        caption: "[Placeholder — Add TradingView input settings screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "TradingView Indicator Walkthrough",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Invite-only Pine Script v5 indicator accessible on web & mobile",
      "Plots daily Call Wall, Put Wall, and Flip Line zones",
      "Built-in TradingView alert conditions for wall touches and regime flips",
      "Clean label placement that stays out of price action",
    ],
    technicalSpecs: [
      { label: "Platform", value: "TradingView (Web, Desktop, Mobile)" },
      { label: "Language", value: "Pine Script v5" },
      { label: "Access", value: "Invite-Only Script" },
      { label: "Version", value: "[Placeholder — Release Version]" },
    ],
    compatibility: [
      "All TradingView plans (Free, Essential, Plus, Premium)",
      "Cross-platform sync via TradingView account",
    ],
    supportedMarkets: [
      "Index & ETF Tickers (SPX, SPY, QQQ, NDX, IWM)",
      "Index Futures (ES1!, NQ1!)",
    ],
    installationSteps: [
      "Provide your TradingView username in your account dashboard.",
      "Open any TradingView chart and click Indicators → Invite-only scripts.",
      "Select GEXZORA Gamma Levels to add it to your chart.",
      "Configure visual style and optional TradingView price alerts.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=core",
  },
  {
    slug: "session-regime-execution",
    category: "strategies",
    name: "Gamma Regime Execution Strategy",
    platformLabel: "Strategies & Algorithms",
    tagline: "Systematic regime-aware strategy template for index futures.",
    overview:
      "Rule-based algorithmic framework that adapts execution bias between mean-reversion inside positive gamma regimes and momentum continuation in negative gamma regimes.",
    statusLabel: "Catalog Template • Ready for Release Details",
    pricingPlaceholder: "[Pricing Placeholder — Configure Plan / License]",
    subscriptionNote:
      "Strategy licensing, risk disclaimers, and deployment notes will be linked here.",
    screenshots: [
      {
        title: "Strategy Execution Logic",
        caption: "[Placeholder — Add Strategy chart execution screenshot]",
      },
      {
        title: "Parameter Configuration",
        caption: "[Placeholder — Add Risk & Regime parameter screenshot]",
      },
    ],
    videoPlaceholder: {
      title: "Algorithm Architecture & Regime Logic",
      durationLabel: "[Video Placeholder]",
      note: "Embed demonstration video URL or hosted MP4 when available.",
    },
    keyFeatures: [
      "Regime-aware execution filter (Calm vs. Fast gamma environments)",
      "Wall-reaction entry and invalidation rules with configurable stops",
      "Session time-window controls and daily loss-limit guardrails",
      "Designed for transparent, deterministic backtesting and forward evaluation",
    ],
    technicalSpecs: [
      { label: "Platform", value: "[NinjaTrader 8 / ATAS — Placeholder]" },
      { label: "Execution Mode", value: "Semi-Automated / Automated" },
      { label: "Risk Controls", value: "Max Daily Loss, Time Filter, Max Contracts" },
      { label: "Version", value: "[Placeholder — Release Version]" },
    ],
    compatibility: [
      "Compatible with supported desktop execution platforms",
      "Supports simulation (Sim) and live brokerage accounts",
    ],
    supportedMarkets: [
      "CME Index Futures (ES, MES, NQ, MNQ)",
      "RTH & Extended Session Windows",
    ],
    installationSteps: [
      "Review full risk disclosures and system requirements.",
      "Import the strategy package into your execution platform.",
      "Run initial validation in a simulated (Sim) account environment.",
      "Configure contract sizing, session hours, and daily risk limits.",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/billing?plan=pro",
  },
];

export function getCategoryMeta(slug: string): IndicatorCategoryMeta | undefined {
  return INDICATOR_CATEGORIES.find((c) => c.slug === slug);
}

export function getProductsByCategory(
  category: IndicatorCategorySlug
): IndicatorProduct[] {
  return INDICATOR_PRODUCTS.filter((p) => p.category === category);
}

export function getProductBySlug(
  category: string,
  slug: string
): IndicatorProduct | undefined {
  return INDICATOR_PRODUCTS.find(
    (p) => p.category === category && p.slug === slug
  );
}
