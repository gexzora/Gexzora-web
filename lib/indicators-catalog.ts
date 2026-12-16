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

export interface IndicatorFeatureGroupItem {
  name: string;
  detail: string;
  optional?: boolean;
}

export interface IndicatorFeatureGroup {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: IndicatorFeatureGroupItem[];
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
  visualPreview?: "gexzora-profile";
  highlights?: string[];
  screenshots: { title: string; caption: string }[];
  videoPlaceholder: { title: string; durationLabel: string; note: string };
  keyFeatures: string[];
  featureGroups?: IndicatorFeatureGroup[];
  panelMap?: { section: string; control: string }[];
  themes?: string[];
  hotkeys?: { keys: string; action: string }[];
  dataNote?: string;
  riskNotice?: string;
  technicalSpecs: { label: string; value: string }[];
  compatibility: string[];
  supportedMarkets: string[];
  installationSteps: string[];
  ctaLabel: string;
  ctaHref: string;
  downloadFilename?: string;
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

const RAW_PRODUCTS: IndicatorProduct[] = [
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
    slug: "gexzora-profile",
    category: "ninjatrader-8",
    name: "GEXZORA Profile (NT8)",
    platformLabel: "NinjaTrader 8",
    tagline:
      "Volume Profile, Market Profile (TPO) & Order Flow in one NT8 indicator — with floating panel, Range Profile & Session Replay.",
    overview:
      "See where the market did business and who is pushing. GEXZORA Profile combines Volume Profile, Delta Profile, Market Profile (TPO), VWAP, automated Naked POC / Value Area tracking, Range Profile analysis, and bar-by-bar Session Replay inside one clean NinjaTrader 8 indicator.",
    statusLabel: "Live Release • NT8 NinjaScript Add-On",
    pricingPlaceholder: "$55/mo • or $79/mo in NT8 Complete Suite",
    subscriptionNote:
      "Includes Gexzora_profile_NJ8.zip add-on, 1–2 NinjaTrader 8 Machine IDs, 5 built-in themes, and all updates.",
    visualPreview: "gexzora-profile",
    highlights: [
      "Volume Profile",
      "TPO Market Profile",
      "Delta / CVD",
      "Key Levels",
      "Session Replay",
    ],
    screenshots: [
      {
        title: "Volume Profile, POC & Value Area",
        caption:
          "Session, daily, weekly, monthly, or custom-window Volume & Delta profiles with VAH, POC, VAL, and VWAP.",
      },
      {
        title: "Floating Control Panel & Session Replay",
        caption:
          "Toggle visibility, TPO letters, Order Flow overlays, Range Profile (Alt+Drag), and bar-by-bar Session Replay without leaving the chart.",
      },
    ],
    videoPlaceholder: {
      title: "GEXZORA Profile — Quick-Start & Feature Walkthrough",
      durationLabel: "NinjaTrader 8 Add-On",
      note: "Import Gexzora_profile_NJ8.zip, press Ctrl + I to attach, and click the floating mini profile button to open the panel.",
    },
    keyFeatures: [
      "Volume Profile, Delta Profile & Composite Profile by session, day, week, month, or custom time window",
      "Market Profile (TPO) with letters/blocks, TPO POC, Value Area, Initial Balance (chart bar, 5, 15, or 30 min) & Profile Structure",
      "Automated Naked POC, optional Naked VAH/VAL, Prior Levels, Overnight High/Low, Touch Counter & Cross Alerts",
      "Toggleable Order Flow suite: CVD strip, adjustable Imbalance markers, POC migration & Mid-Spread trade filter",
      "Drag-to-draw Range Profile (Alt + Drag), Long/Short Risk : Reward tool & PNG Chart Snapshot (Ctrl + Shift + G)",
      "Built-in candle-by-candle Session Replay + optional POC, VAH & VAL Strategy Series for NinjaScript",
    ],
    featureGroups: [
      {
        eyebrow: "PROFILES",
        title: "See where the market did business",
        subtitle:
          "Build profiles by session, day, week, month, or a custom time window.",
        items: [
          {
            name: "Volume Profile",
            detail:
              "Volume at every price with Point of Control (POC) and Value Area (VAH / VAL). Adjustable ticks per row and width.",
          },
          {
            name: "Delta Profile",
            detail:
              "Buy versus sell volume at each price, shown beside the volume profile.",
          },
          {
            name: "Market Profile (TPO)",
            detail:
              "Letters or blocks per time period, TPO POC and Value Area, Initial Balance. Letter period: chart bar, 5, 15 or 30 minutes.",
          },
          {
            name: "Composite Profile",
            detail: "One combined profile across the loaded periods.",
          },
          {
            name: "Daily session zones",
            detail:
              "Start the trading day in Chart, UTC, New York, Chicago, London, India, Tokyo or Sydney time. The panel shows the resulting chart time.",
          },
          {
            name: "Merge and split",
            detail:
              "Right click a profile to merge it with the next one, or undo the merge.",
          },
          {
            name: "Profile structure",
            detail:
              "Peaks and valleys, Poor High / Low, Failed Auction, single print and arbitrage zones, open and close markers.",
          },
          {
            name: "VWAP",
            detail: "VWAP with two standard deviation bands.",
          },
        ],
      },
      {
        eyebrow: "LEVELS",
        title: "The prices that matter, carried forward",
        subtitle: "Reference levels are drawn and labelled automatically.",
        items: [
          {
            name: "Summary HUD",
            detail:
              "Profile summary card with the current values and the change against the previous profile.",
          },
          {
            name: "Naked POC",
            detail:
              "Past POCs that price has not revisited, with the date of origin.",
          },
          {
            name: "Naked VAH / VAL",
            detail: "The same tracking for untouched value area edges.",
            optional: true,
          },
          {
            name: "Prior levels",
            detail: "Previous high, low, POC, value area and VWAP.",
          },
          {
            name: "Touch counter",
            detail:
              "Shows how many times price has returned to prior POC, VAH or VAL.",
          },
          {
            name: "Overnight high / low",
            detail:
              "Based on New York regular trading hours, which you can change.",
          },
          {
            name: "Cross alerts",
            detail:
              "NinjaTrader alert when price crosses the previous POC, VAH or VAL.",
            optional: true,
          },
          {
            name: "Previous profile compare",
            detail:
              "The previous profile drawn in its own lane at real prices, with its POC as a reference line.",
            optional: true,
          },
          {
            name: "Extend lines",
            detail: "Carry POC and value area lines to the right.",
          },
          {
            name: "Strategy series",
            detail:
              "POC, VAH and VAL published as series for NinjaScript strategies.",
            optional: true,
          },
        ],
      },
      {
        eyebrow: "ORDER FLOW",
        title: "Read who is pushing",
        subtitle:
          "Switch these on under ORDER FLOW in the panel. All are off by default.",
        items: [
          {
            name: "CVD strip",
            detail:
              "Cumulative delta along the bottom of the chart, restarting with every profile.",
          },
          {
            name: "Imbalance markers",
            detail:
              "Marks higher volume rows where buying or selling dominates. The minimum delta percentage is adjustable.",
          },
          {
            name: "POC migration",
            detail:
              "A path joining each profile POC, to show whether value is moving up or down.",
          },
          {
            name: "Mid spread trades",
            detail: "Choose whether trades between bid and ask are included.",
          },
        ],
      },
      {
        eyebrow: "TOOLS",
        title: "Analyse, plan and practise",
        subtitle:
          "Built-in chart tools for rapid structure analysis and deliberate practice.",
        items: [
          {
            name: "Range Profile",
            detail:
              "Press the draw button in RANGE PROFILE (or hold Alt) and mark a range on the chart for instant POC, VAH, VAL and stats. Resize, move, dim sessions, place right, or extend levels.",
          },
          {
            name: "Risk : Reward tool",
            detail:
              "Click Long Position or Short Position, then click the chart. Set the target and stop to see the ratio.",
          },
          {
            name: "Session Replay",
            detail:
              "Step forward or back one candle or one session, play automatically, change speed and reset. Profiles build candle by candle.",
          },
          {
            name: "Chart snapshot",
            detail:
              "Press Ctrl + Shift + G to save a PNG to the screenshots folder inside your NinjaTrader 8 documents folder.",
          },
        ],
      },
    ],
    panelMap: [
      {
        section: "VISIBILITY",
        control: "Show or hide candles, profiles, price line, VWAP",
      },
      {
        section: "PROFILE PERIOD / LAYOUT",
        control: "Period type, custom times, width and gap",
      },
      {
        section: "VOLUME / MARKET PROFILE",
        control: "Row size, value area, TPO style and letters",
      },
      {
        section: "LEVELS & HUD",
        control: "HUD, naked POC, prior and overnight levels, alerts",
      },
      {
        section: "DAILY SESSION",
        control: "Time zone and day start hour",
      },
      {
        section: "ORDER FLOW",
        control: "CVD, imbalance, POC migration",
      },
      {
        section: "TOOLS",
        control: "Save / load settings, performance mode, brand tag",
      },
      {
        section: "SESSION REPLAY",
        control: "Practise mode controls",
      },
    ],
    themes: ["Custom", "Gexzora-X", "Gexzora Blue", "Classic", "Silver"],
    hotkeys: [
      { keys: "Ctrl + I", action: "Open Indicators list and add Gexzora Profile" },
      { keys: "Alt + Drag", action: "Draw a custom Range Profile on the chart" },
      {
        keys: "Ctrl + Shift + G",
        action: "Save PNG snapshot to NT8 screenshots folder",
      },
    ],
    dataNote:
      "True buy / sell classification needs tick data. Enable Tick Replay in NinjaTrader 8 for historical delta. Without it, history is estimated from each bar (close against open), so delta, CVD and imbalance are approximations.",
    riskNotice:
      "This indicator is an analysis tool. It does not give trading signals or financial advice and does not guarantee any result. Trading futures and other leveraged products carries a substantial risk of loss. NinjaTrader is a trademark of its owner; Gexzora is not affiliated with or endorsed by NinjaTrader.",
    technicalSpecs: [
      { label: "Platform", value: "NinjaTrader 8 (8.1+)" },
      { label: "Package", value: "Gexzora_profile_NJ8.zip (NinjaScript Add-On)" },
      {
        label: "Session Time Zones",
        value: "Chart, UTC, NY, Chicago, London, India, Tokyo, Sydney",
      },
      {
        label: "Themes",
        value: "5 Presets + Full Custom Colors",
      },
      {
        label: "Strategy Integration",
        value: "Optional POC, VAH & VAL Series",
      },
    ],
    compatibility: [
      "NinjaTrader 8.1 or newer (Windows 64-bit)",
      "Tick Replay recommended for exact historical delta / CVD / imbalance",
      "Supports Minute, Tick, Volume, and Range charts",
    ],
    supportedMarkets: [
      "CME Index Futures (ES, NQ, YM, RTY, MES, MNQ)",
      "Commodities, Metals & Currencies (CL, GC, 6E)",
      "Any instrument loaded in NinjaTrader 8",
    ],
    installationSteps: [
      "Open NinjaTrader 8 Control Center, then go to Tools → Import → NinjaScript Add-On.",
      "Select the Gexzora_profile_NJ8.zip file and confirm import.",
      "Open a chart, press Ctrl + I, and add Gexzora Profile.",
      "Click the floating mini profile button on the chart to open the control panel.",
    ],
    ctaLabel: "Get GEXZORA Profile",
    ctaHref: "/downloads/Gexzora_profile_NJ8.zip",
    downloadFilename: "Gexzora_profile_NJ8.zip",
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

export const COMING_SOON = "Coming soon";

/** Unreleased entries keep their drafts above, but visitors never see placeholder text. */
export const INDICATOR_PRODUCTS: IndicatorProduct[] = RAW_PRODUCTS.map((p) =>
  p.statusLabel.startsWith("Catalog Template")
    ? {
        ...p,
        statusLabel: COMING_SOON,
        pricingPlaceholder: "Price announced at launch",
        subscriptionNote: "This product is still being prepared.",
        screenshots: [],
        technicalSpecs: p.technicalSpecs.filter((spec) => !spec.value.startsWith("[")),
      }
    : p
);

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
