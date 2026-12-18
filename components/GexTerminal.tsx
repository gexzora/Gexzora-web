"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Columns2,
  Copy,
  History,
  Layers,
  LayoutGrid,
  Gauge,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  AlertRule,
  FeatureFlags,
  GexCategory,
  GexPackage,
  GexTerminalPayload,
  HistorySnapshot,
  PlanConfig,
  TickerConfig,
} from "@/lib/types";
import GexzoraBrand from "./GexzoraBrand";
import GlimpzNavLink from "./GlimpzNavLink";
import CommandPalette from "./CommandPalette";
import StrikeProfileChart, {
  formatCompactNumber,
  type StrikeMetricView,
} from "./StrikeProfileChart";
import MultiTickerGrid, { type RadarTickerItem } from "./MultiTickerGrid";
import OrderflowSubplots from "./OrderflowSubplots";
import type { PlaybackSpeed } from "./PlaybackBar";
import UnifiedGexCanvas from "./UnifiedGexCanvas";
import GexControlSidebar, { type SidebarTabMode } from "./GexControlSidebar";
import OfficialPageGuideModal from "./OfficialPageGuideModal";
import DemoDataNotice from "./DemoDataNotice";
import FloatingReplayBar from "./FloatingReplayBar";
import { downloadLevelShareCard, playLevelChime } from "@/lib/level-share-card";
import SplitWorkspace, {
  SPLIT_MODULE_META,
  type SplitModuleId,
  type SplitPaneConfig,
} from "./SplitWorkspace";
import { ThemeToggleButton } from "./ThemeProvider";
import { useClassicSettings } from "@/lib/classic-settings";
import { HISTORY_UI_ENABLED, useMarketStatus } from "@/lib/market-status";
import {
  buildHistoricalSession,
  majorsFromSnapshot,
  strikesFromSnapshot,
} from "@/lib/history-frames";

interface PublicConfig {
  dataMode: "AUTO" | "LIVE" | "DEMO";
  hasApiKey: boolean;
  rthPollSeconds: number;
  features: FeatureFlags;
  announcementBanner: {
    enabled: boolean;
    text: string;
    severity: "info" | "warning" | "critical";
  };
  tickers: TickerConfig[];
}

const TAB_TO_ROUTE: Record<SidebarTabMode, string> = {
  walls: "/classic",
  pulse: "/state",
  velocity: "/orderflow",
  radar: "/radar",
};

export default function GexTerminal({
  initialTab = "walls",
}: {
  initialTab?: SidebarTabMode;
}) {
  const router = useRouter();
  const [ticker, setTicker] = useState("SPX");
  const [primaryTab, setPrimaryTab] = useState<SidebarTabMode>(initialTab);

  const navigateTab = useCallback(
    (tab: SidebarTabMode) => {
      setPrimaryTab(tab);
      router.push(TAB_TO_ROUTE[tab]);
    },
    [router]
  );
  const [category, setCategory] = useState<GexCategory>("zero");
  const [barSource, setBarSource] = useState<"vol" | "oi">("vol");
  const [showPriors, setShowPriors] = useState(true);
  const [stateMetric, setStateMetric] = useState<StrikeMetricView>("net_gex");
  const [showFuturesOverlay, setShowFuturesOverlay] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [splitPanes, setSplitPanes] = useState<SplitPaneConfig[]>([]);
  const splitView = splitPanes.length >= 2;
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [splitMenuPos, setSplitMenuPos] = useState<{ left: number; top: number } | null>(null);
  const splitBtnRef = useRef<HTMLButtonElement | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const lastChimeAtRef = useRef<number>(0);

  const makeSplitPane = useCallback(
    (mod: SplitModuleId, seedTicker?: string): SplitPaneConfig => ({
      id: `${mod}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      module: mod,
      ticker: seedTicker || ticker,
      category,
      showFutures: showFuturesOverlay,
      barSource,
      showPriors,
      stateMetric,
      pulseView: "ladder",
    }),
    [ticker, category, showFuturesOverlay, barSource, showPriors, stateMetric]
  );

  // Restore saved independent Split panes (strictly capped at 3 tabs max)
  useEffect(() => {
    try {
      const raw = localStorage.getItem("gexzora.splitPanesV2");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        setSplitPanes((parsed as SplitPaneConfig[]).slice(0, 3));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSplitPanes = (next: SplitPaneConfig[]) => {
    try {
      localStorage.setItem("gexzora.splitPanesV2", JSON.stringify(next.slice(0, 3)));
    } catch {
      // ignore storage errors
    }
  };

  const activeSplitSeed: SplitModuleId =
    primaryTab === "pulse"
      ? "pulse"
      : primaryTab === "velocity"
      ? "velocity"
      : primaryTab === "radar"
      ? "radar"
      : "walls";

  const handleAddSplitTab = (mod: SplitModuleId) => {
    setSplitMenuOpen(false);
    const current =
      splitPanes.length >= 2 ? splitPanes : [makeSplitPane(activeSplitSeed)];
    if (current.some((p) => p.module === mod) || current.length >= 3) return;
    const next = [...current, makeSplitPane(mod)].slice(0, 3);
    setSplitPanes(next);
    persistSplitPanes(next);
  };

  const handleExitSplit = (keepTab?: SplitModuleId) => {
    setSplitMenuOpen(false);
    setSplitPanes([]);
    persistSplitPanes([]);
    if (
      keepTab === "walls" ||
      keepTab === "pulse" ||
      keepTab === "velocity" ||
      keepTab === "radar"
    ) {
      setPrimaryTab(keepTab);
    }
  };

  const handleUpdateSplitPane = (
    slotIdx: number,
    patch: Partial<SplitPaneConfig>
  ) => {
    const next = splitPanes.map((p, i) =>
      i === slotIdx ? { ...p, ...patch } : p
    );
    setSplitPanes(next);
    persistSplitPanes(next);
  };

  const handleCloseSplitPane = (slotIdx: number) => {
    const remaining = splitPanes.filter((_, i) => i !== slotIdx);
    if (remaining.length < 2) {
      handleExitSplit(remaining[0]?.module);
      return;
    }
    setSplitPanes(remaining);
    persistSplitPanes(remaining);
  };

  // Auto-collapse sidebar only on ultra-narrow screens (<520px); keep both side-by-side on half-screen & desktop
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncCollapse = () => {
      if (window.innerWidth < 520) setSidebarCollapsed(true);
      else if (window.innerWidth >= 520) setSidebarCollapsed(false);
    };
    if (window.innerWidth < 520) setSidebarCollapsed(true);
    window.addEventListener("resize", syncCollapse);
    return () => window.removeEventListener("resize", syncCollapse);
  }, []);
  const inFlightRef = useRef(false);
  const { settings, update: updateSettings, reset: resetSettings } =
    useClassicSettings();
  const market = useMarketStatus();

  // Recorded-session (historical) replay by calendar date
  const [historyDate, setHistoryDate] = useState<string | null>(null);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [dateRecords, setDateRecords] = useState<HistorySnapshot[]>([]);
  const [dateLoading, setDateLoading] = useState(false);

  const handleStartSidebarResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(240, Math.min(460, startW + (startX - ev.clientX)));
      setSidebarWidth(Math.round(next));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Playback engine
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);

  // Modals & Drawers
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyMode, setHistoryMode] = useState<"eod" | "intraday">("eod");
  const [historyRecords, setHistoryRecords] = useState<HistorySnapshot[]>([]);
  const [historySource, setHistorySource] = useState<string>("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [livePayload, setPayload] = useState<GexTerminalPayload | null>(null);
  const [radarItems, setRadarItems] = useState<RadarTickerItem[]>([]);
  const [publicConfig, setPublicConfig] = useState<PublicConfig | null>(null);
  const [authContext, setAuthContext] = useState<{
    authenticated: boolean;
    user: { id: string; email: string; name: string; planId: string } | null;
    plan: PlanConfig | null;
  }>({ authenticated: false, user: null, plan: null });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<"levels" | "pine" | null>(null);

  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [alertPriceInput, setAlertPriceInput] = useState("");
  const [alertChannel, setAlertChannel] = useState<
    "WEB" | "DISCORD" | "TELEGRAM"
  >("WEB");
  const [discordWebhook, setDiscordWebhook] = useState("");

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "walls" || t === "pulse" || t === "velocity" || t === "radar") {
      setPrimaryTab(t);
    }
    const sym = params.get("ticker");
    if (sym) setTicker(sym.toUpperCase());
  }, []);

  const activePkg: GexPackage =
    primaryTab === "pulse"
      ? "state"
      : primaryTab === "velocity"
      ? "orderflow"
      : "classic";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fetchData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const gexPromise = fetch(
        `/api/gex?ticker=${encodeURIComponent(ticker)}&pkg=${
          splitView ? "state" : activePkg
        }&category=${category}`,
        { cache: "no-store" }
      );
      const splitFlowPromise = splitView
        ? fetch(
            `/api/gex?ticker=${encodeURIComponent(ticker)}&pkg=orderflow&category=${category}`,
            { cache: "no-store" }
          )
        : Promise.resolve(null);
      const radarPromise =
        !splitView && primaryTab === "radar"
          ? fetch(`/api/gex/radar?pkg=${activePkg}&category=${category}`, {
              cache: "no-store",
            })
          : Promise.resolve(null);
      const alertsPromise = toolsOpen
        ? fetch("/api/alerts", { cache: "no-store" })
        : Promise.resolve(null);

      const [gexRes, splitFlowRes, radarRes, alertsRes] = await Promise.all([
        gexPromise,
        splitFlowPromise,
        radarPromise,
        alertsPromise,
      ]);

      const data = await gexRes.json();
      if (!gexRes.ok) {
        setErrorMsg(data.error || "Failed to load terminal feed");
        return;
      }
      let nextPayload = data.payload;
      if (splitFlowRes && splitFlowRes.ok) {
        const flowJson = await splitFlowRes.json();
        if (flowJson?.payload?.intradayFlow?.length) {
          nextPayload = {
            ...nextPayload,
            intradayFlow: flowJson.payload.intradayFlow,
          };
        }
      }
      setErrorMsg(null);
      setPayload(nextPayload);
      setPublicConfig(data.publicConfig);
      if (data.authContext) setAuthContext(data.authContext);

      if (radarRes && radarRes.ok) {
        const rData = await radarRes.json();
        setRadarItems(rData.items || []);
      }

      if (alertsRes && alertsRes.ok) {
        const aData = await alertsRes.json();
        setAlerts(aData.alerts || []);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [ticker, activePkg, category, primaryTab, toolsOpen, splitView, splitPanes]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/gex/history?ticker=${encodeURIComponent(ticker)}&dates=1`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setAvailableDates(d.dates || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ticker, historyDate]);

  useEffect(() => {
    if (!historyDate) {
      setDateRecords([]);
      return;
    }
    let cancelled = false;
    setDateLoading(true);
    fetch(
      `/api/gex/history?ticker=${encodeURIComponent(ticker)}&date=${historyDate}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setDateRecords(d.records || []);
      })
      .catch(() => {
        if (!cancelled) setDateRecords([]);
      })
      .finally(() => {
        if (!cancelled) setDateLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [historyDate, ticker]);

  useEffect(() => {
    if (!historyOpen) return;
    fetch(
      `/api/gex/history?ticker=${encodeURIComponent(ticker)}&mode=${historyMode}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        setHistoryRecords(d.records || []);
        setHistorySource(d.source || "");
      })
      .catch(() => {});
  }, [historyOpen, historyMode, ticker]);

  useEffect(() => {
    setLoading(true);
    setIsPlaying(false);
    setReplayIndex(null);
    fetchData();
  }, [fetchData]);

  const historySession = useMemo(
    () => (historyDate ? buildHistoricalSession(dateRecords) : null),
    [historyDate, dateRecords]
  );

  // In historical mode or live-session replay, derive the exact frame's strikes, Volume/OI & majors
  const payload: GexTerminalPayload | null = useMemo(() => {
    if (!livePayload) return null;
    if (historySession) {
      const { points, frames } = historySession;
      const idx =
        replayIndex !== null
          ? Math.max(0, Math.min(points.length - 1, replayIndex))
          : points.length - 1;
      const frame = frames[idx];
      return {
        ...livePayload,
        source: "DEMO_SIMULATED" as const,
        spot: frame ? frame.spot : livePayload.spot,
        sumGexVol: frame ? frame.sumGexVol : 0,
        sumGexOi: frame ? frame.sumGexOi : 0,
        majors: frame ? majorsFromSnapshot(frame) : livePayload.majors,
        strikes: frame ? strikesFromSnapshot(frame) : [],
        intradayFlow: points,
        futures: livePayload.futures,
      };
    }

    // Live-session replay: only the price moves. Volume, OI and the walls stay at
    // the latest real reading, because past strike data is not recorded for this
    // session. (They used to be scaled artificially, which showed invented values.)
    if (replayIndex !== null && livePayload.intradayFlow?.length) {
      const points = livePayload.intradayFlow;
      const idx = Math.max(0, Math.min(points.length - 1, replayIndex));
      if (idx < points.length - 1) {
        const pt = points[idx];
        return { ...livePayload, spot: pt.close ?? pt.spot };
      }
    }

    return livePayload;
  }, [livePayload, historySession, replayIndex]);

  const handleChangeHistoryDate = (d: string | null) => {
    setIsPlaying(false);
    setReplayIndex(null);
    setHistoryDate(d);
  };

  // Zero-delay live background updates (paused while scrubbing/playing replay)
  useEffect(() => {
    if (!autoRefresh || replayIndex !== null || isPlaying || historyDate) return;
    const pollMs = Math.max(1, publicConfig?.rthPollSeconds ?? 1) * 1000;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = async () => {
      await fetchData();
      if (!cancelled) {
        timer = setTimeout(tick, pollMs);
      }
    };
    timer = setTimeout(tick, pollMs);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [
    autoRefresh,
    replayIndex,
    isPlaying,
    historyDate,
    fetchData,
    publicConfig?.rthPollSeconds,
  ]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || !payload?.intradayFlow?.length) return;
    const total = payload.intradayFlow.length;
    const stepMs = Math.max(160, Math.round(750 / playbackSpeed));
    const timer = setInterval(() => {
      setReplayIndex((prev) => {
        const cur = prev === null ? 0 : prev;
        if (cur >= total - 1) {
          setIsPlaying(false);
          return null;
        }
        return cur + 1;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, payload?.intradayFlow?.length]);

  const handleTogglePlay = () => {
    const total = payload?.intradayFlow?.length ?? 0;
    if (total < 2) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (replayIndex === null || replayIndex >= total - 1) {
      setReplayIndex(0);
    }
    setIsPlaying(true);
  };

  const handleSelectReplayIndex = (idx: number | null) => {
    setIsPlaying(false);
    setReplayIndex(idx);
  };

  const handleJumpLive = () => {
    setIsPlaying(false);
    setReplayIndex(null);
  };

  const handleJumpLast30m = () => {
    const pts = payload?.intradayFlow || [];
    if (pts.length < 2) return;
    const lastTs = pts[pts.length - 1].timestamp;
    const targetTs = lastTs - 30 * 60;
    let bestIdx = Math.max(0, pts.length - 16);
    for (let i = pts.length - 1; i >= 0; i--) {
      if (pts[i].timestamp <= targetTs) {
        bestIdx = i;
        break;
      }
    }
    setIsPlaying(false);
    setReplayIndex(bestIdx);
  };

  const handleCycleSpeed = () => {
    const order: PlaybackSpeed[] = [1, 2, 5, 0.5];
    const next = order[(order.indexOf(playbackSpeed) + 1) % order.length];
    setPlaybackSpeed(next);
  };

  const flowPoints = payload?.intradayFlow || [];
  const activeReplayPoint =
    replayIndex !== null && flowPoints[replayIndex]
      ? flowPoints[replayIndex]
      : null;

  const displaySpot = activeReplayPoint
    ? activeReplayPoint.close ?? activeReplayPoint.spot
    : payload?.spot ?? 0;

  // Exact Affine & Additive conversion helper
  const convMultiplier =
    showFuturesOverlay && payload?.futures ? payload.futures.multiplier : 1;
  const convAdditive =
    showFuturesOverlay && payload?.futures ? payload.futures.additive : 0;

  const toDisplayNumeric = (p: number) => p * convMultiplier + convAdditive;
  const displayPrice = (p: number) => toDisplayNumeric(p).toFixed(2);
  const toCashNumeric = (displayLevel: number) =>
    convMultiplier !== 0 ? (displayLevel - convAdditive) / convMultiplier : displayLevel;

  const displaySymbol =
    showFuturesOverlay && payload?.futures
      ? payload.futures.contract || payload.futures.futuresSymbol
      : payload?.ticker || ticker;

  const copyLevels = () => {
    if (!payload) return;
    const txt = `${displaySymbol} | Spot ${displayPrice(payload.spot)} | Call Wall ${displayPrice(payload.majors.callWall)} | Zero Gamma ${displayPrice(payload.majors.zeroGamma)} | Put Wall ${displayPrice(payload.majors.putWall)}`;
    navigator.clipboard.writeText(txt);
    setCopiedType("levels");
    notify(`Copied ${displaySymbol} key levels`);
    setTimeout(() => setCopiedType(null), 1600);
  };

  const copyPineScript = () => {
    if (!payload) return;
    const cw = displayPrice(payload.majors.callWall);
    const zg = displayPrice(payload.majors.zeroGamma);
    const pw = displayPrice(payload.majors.putWall);
    const pine = `//@version=5\nindicator("${displaySymbol} GEXZORA Levels", overlay=true)\nhline(${cw}, "Call Wall", color=color.new(#10b981, 15), linestyle=hline.style_dashed)\nhline(${zg}, "Zero Gamma", color=color.new(#eab308, 15), linestyle=hline.style_dotted)\nhline(${pw}, "Put Wall", color=color.new(#f43f5e, 15), linestyle=hline.style_dashed)`;
    navigator.clipboard.writeText(pine);
    setCopiedType("pine");
    notify(`Copied PineScript v5 for ${displaySymbol}`);
    setTimeout(() => setCopiedType(null), 1600);
  };

  const armAlertAtStrike = async (displayLevel: number) => {
    if (!Number.isFinite(displayLevel) || displayLevel <= 0 || !payload) return;
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker: payload.ticker,
          targetPrice: Number(toCashNumeric(displayLevel).toFixed(2)),
          condition: "NEAR",
          channel: alertChannel,
          discordWebhookUrl: discordWebhook,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setAlerts(d.alerts || []);
        notify(`Armed ${alertChannel} alert: ${displaySymbol} @ ${displayLevel.toFixed(2)}`);
      }
    } catch {
      notify("Failed to arm alert");
    }
  };

  const removeAlert = async (id: string) => {
    const res = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const d = await res.json();
      setAlerts(d.alerts || []);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthContext({ authenticated: false, user: null, plan: null });
    notify("Signed out");
    fetchData();
  };

  const addQuickAlert = () => {
    const level = Number(alertPriceInput);
    if (!Number.isFinite(level) || level <= 0) return;
    armAlertAtStrike(level);
    setAlertPriceInput("");
  };

  const features = publicConfig?.features;
  const feedLive = livePayload?.source === "LIVE_GEXBOT" && !historyDate;

  // Live browser tab title + optional proximity audio chime on key gamma levels
  useEffect(() => {
    if (!payload || !displaySpot) return;
    const calm = displaySpot >= payload.majors.zeroGamma;
    document.title = `${payload.ticker} ${displaySpot.toFixed(2)} · ${
      calm ? "CALM" : "FAST"
    } | GEXZORA`;

    if (soundAlerts && replayIndex === null) {
      const now = Date.now();
      if (now - lastChimeAtRef.current > 60_000) {
        const tol = displaySpot * 0.0005;
        if (Math.abs(displaySpot - payload.majors.callWall) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("ceiling");
        } else if (Math.abs(displaySpot - payload.majors.putWall) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("floor");
        } else if (Math.abs(displaySpot - payload.majors.zeroGamma) <= tol) {
          lastChimeAtRef.current = now;
          playLevelChime("flip");
        }
      }
    }
  }, [payload, displaySpot, soundAlerts, replayIndex]);

  useEffect(() => {
    return () => {
      document.title = "GEXZORA | Institutional Gamma Exposure & Options Terminal";
    };
  }, []);
  // "LIVE" is only claimed while the market is actually open
  const isLive = feedLive && market?.phase === "open";
  const tickersList = publicConfig?.tickers || [
    { symbol: "SPX", name: "S&P 500 Index", category: "Indices", enabled: true, featured: true, defaultStrikeRangePct: 2.5 },
    { symbol: "SPY", name: "SPDR S&P 500", category: "ETFs", enabled: true, featured: true, defaultStrikeRangePct: 3.0 },
    { symbol: "QQQ", name: "Invesco QQQ", category: "ETFs", enabled: true, featured: true, defaultStrikeRangePct: 3.5 },
    { symbol: "NDX", name: "Nasdaq 100", category: "Indices", enabled: true, featured: true, defaultStrikeRangePct: 2.5 },
    { symbol: "NVDA", name: "NVIDIA", category: "Mag 7", enabled: true, featured: true, defaultStrikeRangePct: 6.0 },
    { symbol: "TSLA", name: "Tesla", category: "Mag 7", enabled: true, featured: false, defaultStrikeRangePct: 7.0 },
  ];

  const stateMetricOptions: {
    id: StrikeMetricView;
    label: string;
    short: string;
    plainHint: string;
    enabled: boolean;
  }[] = [
    {
      id: "net_gex",
      label: "Gamma (Walls)",
      short: "Gamma",
      plainHint:
        "Shows where dealers act as shock absorbers (green = sticky ceiling, red = acceleration zone).",
      enabled: true,
    },
    {
      id: "dex",
      label: "Direction (Delta)",
      short: "Delta",
      plainHint:
        "Shows directional hedging balance at every strike — green indicates bullish delta weight, red indicates bearish.",
      enabled: features?.dex ?? true,
    },
    {
      id: "vanna",
      label: "Volatility (Vanna)",
      short: "Vanna",
      plainHint:
        "Shows buying/selling pressure triggered when Implied Volatility (VIX) rises or cools.",
      enabled: features?.vanna ?? true,
    },
    {
      id: "charm",
      label: "Time Decay (Charm)",
      short: "Charm",
      plainHint:
        "Shows automatic time-decay hedging flows pushing price into the afternoon close.",
      enabled: features?.charm ?? true,
    },
  ];

  const modeTabs = (
    [
      { id: "walls", title: "Z-Gamma", icon: BarChart3, enabled: features?.classicGex ?? true },
      { id: "pulse", title: "D-Pulse", icon: Layers, enabled: features?.stateGex ?? true },
      { id: "velocity", title: "Velocity-X", icon: Activity, enabled: true },
      { id: "radar", title: "Market Radar", icon: LayoutGrid, enabled: true },
    ] as const
  ).filter((t) => t.enabled);

  return (
    <div
      className={`flex min-h-screen flex-col bg-[#030509] text-[#dce3ee] ${
        settings.font === "mono" ? "gz-font-mono" : "gz-font-sans"
      }`}
    >
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        tickers={publicConfig?.tickers || []}
        onSelectTicker={(sym) => setTicker(sym)}
        onSelectWorkspace={(v) =>
          navigateTab(v === "radar" ? "radar" : v === "matrix" ? "pulse" : "walls")
        }
      />

      <OfficialPageGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        ticker={ticker}
        payload={payload}
        futures={payload?.futures}
        showFuturesOverlay={showFuturesOverlay}
      />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-sky-500/40 bg-[#0a101d] px-4 py-2.5 font-mono text-xs text-white shadow-2xl"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Tools & Alerts Drawer */}
      <AnimatePresence>
        {toolsOpen && payload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
            onClick={() => setToolsOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="flex h-full w-full max-w-sm flex-col justify-between border-l border-white/10 bg-[#070a10] p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 className="font-display text-base font-bold text-white">
                    Tools, Export & Level Alerts
                  </h2>
                  <button
                    onClick={() => setToolsOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Copy Levels & PineScript */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-300">
                    Export {displaySymbol} Levels
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <button
                      onClick={copyLevels}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2.5 text-white hover:bg-white/[0.08]"
                    >
                      {copiedType === "levels" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      Copy Levels
                    </button>
                    <button
                      onClick={copyPineScript}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 py-2.5 text-sky-200 hover:bg-sky-500/25"
                    >
                      {copiedType === "pine" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Code2 className="h-3.5 w-3.5" />
                      )}
                      PineScript v5
                    </button>
                  </div>
                </div>

                {/* Level Alerts */}
                {features?.alerts !== false && (
                  <div className="space-y-3 border-t border-white/10 pt-5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Bell className="h-3.5 w-3.5 text-amber-400" />
                        Price Level Alerts ({alerts.length})
                      </span>
                    </div>
                    <div className="flex gap-1 rounded-lg border border-white/10 bg-black/50 p-0.5 font-mono text-[10px]">
                      {(["WEB", "DISCORD"] as const).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setAlertChannel(ch)}
                          className={`flex-1 rounded py-1 ${
                            alertChannel === ch
                              ? "bg-[#1d9bf0]/25 font-bold text-sky-300"
                              : "text-slate-400"
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                    {alertChannel === "DISCORD" && (
                      <input
                        type="url"
                        value={discordWebhook}
                        onChange={(e) => setDiscordWebhook(e.target.value)}
                        placeholder="https://discord.com/api/webhooks/..."
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white"
                      />
                    )}
                    <p className="text-xs text-slate-400">
                      Click any strike on the chart, or enter a price level below:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.5"
                        value={alertPriceInput}
                        onChange={(e) => setAlertPriceInput(e.target.value)}
                        placeholder={`e.g. ${displayPrice(payload.majors.zeroGamma)}`}
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        onClick={addQuickAlert}
                        className="rounded-xl bg-[#1d9bf0] px-4 py-2 font-mono text-xs font-bold text-white hover:brightness-110"
                      >
                        Arm
                      </button>
                    </div>
                    <div className="space-y-1.5 font-mono text-xs">
                      {alerts.map((a) => (
                        <div
                          key={a.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                            a.triggered
                              ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                              : "border-white/10 bg-black/40 text-slate-300"
                          }`}
                        >
                          <div>
                            <div>
                              {a.ticker} @ {a.targetPrice}
                            </div>
                            <div className="text-[9px] text-slate-500">
                              {a.channel} • {a.triggered ? "TRIGGERED" : "ARMED"}
                            </div>
                          </div>
                          <button
                            onClick={() => removeAlert(a.id)}
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Navigation */}
                <div className="space-y-2 border-t border-white/10 pt-5 font-mono text-xs">
                  <div className="text-[10px] uppercase text-slate-500">
                    Navigation
                  </div>
                  <Link
                    href="/"
                    className="block rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-slate-200 hover:bg-white/[0.07]"
                  >
                    Home & Plans →
                  </Link>
                  <Link
                    href="/monitor"
                    className="block rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-amber-200 hover:bg-amber-400/20"
                  >
                    Gexzora Glimpz (regime · walls · flow) →
                  </Link>
                  <Link
                    href="/indicators"
                    className="block rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sky-300 hover:bg-white/[0.07]"
                  >
                    NinjaTrader 8 & ATAS Add-Ons →
                  </Link>
                  <Link
                    href="/admin"
                    className="block rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-slate-200 hover:bg-white/[0.07]"
                  >
                    Operations Admin Console →
                  </Link>
                  {authContext.authenticated && (
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <span>Sign Out ({authContext.user?.email})</span>
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional Admin Announcement Banner */}
      {publicConfig?.announcementBanner?.enabled &&
        publicConfig.announcementBanner.text && (
          <div
            className={`flex items-center justify-between border-b px-4 py-1 text-xs ${
              publicConfig.announcementBanner.severity === "critical"
                ? "border-rose-800/70 bg-rose-950/70 text-rose-200"
                : publicConfig.announcementBanner.severity === "warning"
                ? "border-amber-800/70 bg-amber-950/60 text-amber-200"
                : "border-[#171c26] bg-[#070a10] text-sky-300"
            }`}
          >
            <span className="truncate">{publicConfig.announcementBanner.text}</span>
            <Link
              href="/admin"
              className="ml-4 shrink-0 rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] hover:bg-white/20"
            >
              Admin →
            </Link>
          </div>
        )}

      {/* SLIM SINGLE-ROW GLOBAL HEADER */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060910]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-2 px-3 py-1.5">
          {/* Left: Brand + Ticker Pills + Search */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/" className="shrink-0">
              <GexzoraBrand compact />
            </Link>

            <div className="hidden h-5 w-px bg-white/10 sm:block" />
            <GlimpzNavLink />

            {/* Compact Mode Switcher Tabs */}
            <div className="hidden min-w-0 items-center gap-1 overflow-x-auto lg:flex">
              {modeTabs.map((tab) => {
                const Icon = tab.icon;
                const active = !splitView && primaryTab === tab.id;
                return (
                  <Link
                    key={tab.id}
                    href={TAB_TO_ROUTE[tab.id]}
                    onClick={() => {
                      setSplitPanes([]);
                      persistSplitPanes([]);
                      setPrimaryTab(tab.id);
                    }}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                      active
                        ? "border border-sky-400/50 bg-[#1d9bf0]/20 text-white"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? "text-sky-400" : "text-slate-500"
                      }`}
                    />
                    <span>{tab.title}</span>
                  </Link>
                );
              })}
              <button
                ref={splitBtnRef}
                type="button"
                onClick={() => {
                  const rect = splitBtnRef.current?.getBoundingClientRect();
                  if (rect) {
                    setSplitMenuPos({
                      left: Math.max(8, Math.min(rect.left, window.innerWidth - 268)),
                      top: rect.bottom + 8,
                    });
                  }
                  setSplitMenuOpen((v) => !v);
                }}
                title="Split screen with another tab (max 3 tabs)"
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                  splitView
                    ? "border border-emerald-400/60 bg-emerald-500/20 text-white"
                    : "text-slate-300 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Columns2
                  className={`h-3.5 w-3.5 ${
                    splitView ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span>
                  {splitView ? `Split (${splitPanes.length}/3)` : "Split"}
                </span>
              </button>
              <Link
                href="/monitor"
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-300/90 transition hover:bg-amber-400/10 hover:text-amber-200"
              >
                <Gauge className="h-3.5 w-3.5 text-amber-400" />
                <span><span className="hidden 2xl:inline">Gexzora </span>Glimpz</span>
              </Link>
            </div>
          </div>

          {/* Right: Quick Search, Status, Page Guide, Past Days, Tools */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:text-white md:inline-flex"
              title="Search symbols (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-sky-400" />
              <span>{ticker}</span>
            </button>

            {(() => {
              const marketClosed = market && market.phase !== "open";
              const demo = !!livePayload && !feedLive && !historyDate && !marketClosed;
              const text = marketClosed
                ? market.label
                : demo
                ? "DEMO"
                : !market
                ? "…"
                : isLive
                ? "LIVE"
                : market.label;
              const tone = marketClosed
                ? "border-slate-700/60 bg-slate-800/60 text-slate-400"
                : isLive
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : demo
                ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
                : "border-slate-700/60 bg-slate-800/60 text-slate-400";
              return (
                <span
                  title={market?.hint}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1 font-mono text-[10px] font-bold ${tone}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLive
                        ? "animate-pulse bg-emerald-400"
                        : marketClosed
                        ? "bg-slate-500"
                        : "bg-current opacity-70"
                    }`}
                  />
                  <span>{text}</span>
                </span>
              );
            })()}

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 font-mono text-[10px] text-slate-300 hover:text-white sm:inline-flex"
              title="Toggle Auto-Update"
            >
              {autoRefresh ? (
                <Pause className="h-3 w-3 text-emerald-400" />
              ) : (
                <Play className="h-3 w-3 text-slate-400" />
              )}
              <span>
                {autoRefresh ? `${publicConfig?.rthPollSeconds ?? 1}s` : "Paused"}
              </span>
            </button>

            <button
              type="button"
              onClick={fetchData}
              className="shrink-0 rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-300 hover:text-white"
              title="Refresh now"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className={`${settings.simple || !HISTORY_UI_ENABLED ? "!hidden" : ""} hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[10px] sm:inline-flex ${
                historyOpen
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
              }`}
            >
              <History className="h-3 w-3 text-sky-400" />
              <span>History</span>
            </button>

            <button
              type="button"
              onClick={() => setReplayOpen((v) => !v)}
              title="Open floating draggable Session Replay controls (works across all panes)"
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
                replayOpen || replayIndex !== null
                  ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                  : "border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
              }`}
            >
              <Play className="h-3 w-3 fill-current text-sky-400" />
              <span className="hidden 2xl:inline">Replay</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundAlerts((v) => !v)}
              title={
                soundAlerts
                  ? "Mute level proximity audio chime"
                  : "Enable audio chime when price touches Ceiling, Floor, or Flip Line"
              }
              aria-label="Toggle level audio chime"
              className={`hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 font-mono text-[10px] font-semibold transition sm:inline-flex ${
                soundAlerts
                  ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {soundAlerts ? (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={!payload}
              onClick={() => {
                if (payload) {
                  downloadLevelShareCard(payload, {
                    showFutures: showFuturesOverlay,
                  });
                }
              }}
              title="Download shareable PNG level snapshot card"
              className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[10px] font-bold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40 sm:inline-flex"
            >
              <Share2 className="h-3 w-3 text-sky-400" />
              <span className="hidden 2xl:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <BookOpen className="h-3 w-3" />
              <span className="hidden 2xl:inline">Guide</span>
            </button>

            <button
              type="button"
              onClick={() => setToolsOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-sky-200 hover:bg-sky-500/20"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span className="hidden 2xl:inline">Tools</span>
              {alerts.length > 0 && (
                <span className="rounded-full bg-amber-400 px-1 text-[9px] font-bold text-black">
                  {alerts.length}
                </span>
              )}
            </button>

            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <DemoDataNotice source={livePayload?.source} />

      {/* Collapsible Historical / EOD Snapshot Panel */}
      <AnimatePresence>
        {HISTORY_UI_ENABLED && historyOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-white/[0.08] bg-[#070a10] px-4 py-3"
          >
            <div className="mx-auto max-w-[1600px]">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-white">
                    {ticker} Historical EOD & Recorded Snapshots ({historySource || "LOADING"})
                  </h3>
                </div>
                <div className="flex rounded-lg border border-white/10 bg-black/50 p-0.5 font-mono text-[10px]">
                  <button
                    onClick={() => setHistoryMode("eod")}
                    className={`rounded px-2.5 py-1 ${
                      historyMode === "eod"
                        ? "bg-[#1d9bf0]/25 font-bold text-sky-300"
                        : "text-slate-400"
                    }`}
                  >
                    Daily close
                  </button>
                  <button
                    onClick={() => setHistoryMode("intraday")}
                    className={`rounded px-2.5 py-1 ${
                      historyMode === "intraday"
                        ? "bg-[#1d9bf0]/25 font-bold text-sky-300"
                        : "text-slate-400"
                    }`}
                  >
                    Recorded Ticks
                  </button>
                </div>
              </div>
              {historyRecords.length === 0 ? (
                <div className="py-3 text-center font-mono text-xs text-slate-500">
                  No intraday snapshots recorded yet — snapshots save automatically every 30s.
                </div>
              ) : (
                <div className="max-h-44 overflow-auto">
                  <table className="w-full border-collapse text-left font-mono text-[11px] tabular-nums">
                    <thead className="border-b border-white/10 text-[10px] text-slate-500">
                      <tr>
                        <th className="py-1.5 pr-3">Date / Time</th>
                        <th className="py-1.5 pr-3">Spot</th>
                        <th className="py-1.5 pr-3 text-emerald-400">Major Pos</th>
                        <th className="py-1.5 pr-3 text-amber-300">Zero γ</th>
                        <th className="py-1.5 pr-3 text-rose-400">Major Neg</th>
                        <th className="py-1.5 text-right">Net γ Vol</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {historyRecords
                        .slice()
                        .reverse()
                        .map((r, i) => (
                          <tr key={i} className="hover:bg-white/[0.02]">
                            <td className="py-1 pr-3 text-slate-400">
                              {r.dateLabel} {r.timeLabel}
                            </td>
                            <td className="py-1 pr-3 text-cyan-300">
                              {r.spot.toFixed(2)}
                            </td>
                            <td className="py-1 pr-3 text-emerald-400">
                              {r.callWall}
                            </td>
                            <td className="py-1 pr-3 text-amber-300">
                              {r.zeroGamma}
                            </td>
                            <td className="py-1 pr-3 text-rose-400">
                              {r.putWall}
                            </td>
                            <td className="py-1 text-right text-slate-200">
                              {formatCompactNumber(r.sumGexVol)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {errorMsg && (
        <div className="border-b border-rose-500/40 bg-rose-950/40 px-4 py-2 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* MAIN GEXBOT-STYLE SPLIT TERMINAL FRAME (Side-by-side on >=768px, slide-over drawer on mobile) */}
      <div className="relative flex flex-1 flex-row overflow-hidden">
        {/* Left Main Content Canvas */}
        <main className="min-w-0 flex-1">
          {/* VERTICAL SPLIT WORKSPACE (2 or 3 Independent Columns Max, Common Replay Only) */}
          {payload && splitView && (
            <SplitWorkspace
              panes={splitPanes}
              tickers={tickersList}
              pollSeconds={publicConfig?.rthPollSeconds ?? 1}
              autoRefresh={autoRefresh}
              replayIndex={replayIndex}
              isPlaying={isPlaying}
              historyDate={historyDate}
              availableDates={availableDates}
              historyLoading={dateLoading}
              onChangeHistoryDate={handleChangeHistoryDate}
              onUpdatePane={handleUpdateSplitPane}
              onClosePane={handleCloseSplitPane}
              onOpenGuide={() => setGuideOpen(true)}
              settings={settings}
              onChangeSettings={updateSettings}
              onResetSettings={resetSettings}
              marketLabel={market?.phase === "open" ? null : market?.label ?? null}
              features={features}
            />
          )}

          {/* TAB 1: UNIFIED GEXBOT CLASSIC CANVAS */}
          {payload && !splitView && primaryTab === "walls" && (
            <div className="h-[calc(100vh-45px)]">
              <UnifiedGexCanvas
                ticker={payload.ticker}
                spot={displaySpot}
                majors={payload.majors}
                strikes={payload.strikes}
                points={payload.intradayFlow}
                futures={payload.futures}
                showFuturesOverlay={showFuturesOverlay}
                barSource={barSource}
                showPriors={showPriors}
                replayIndex={replayIndex}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
                onToggleBarSource={() =>
                  setBarSource((m) => (m === "vol" ? "oi" : "vol"))
                }
                onTogglePriors={() => setShowPriors((v) => !v)}
                onOpenGuide={() => setGuideOpen(true)}
                settings={settings}
                onChangeSettings={updateSettings}
                onResetSettings={resetSettings}
                updatedAt={livePayload?.timestamp}
                marketLabel={market?.phase === "open" ? null : market?.label ?? null}
                historyDate={historyDate}
                availableDates={availableDates}
                historyLoading={dateLoading}
                onChangeHistoryDate={handleChangeHistoryDate}
              />
            </div>
          )}

          {/* TAB 2: DEALER PULSE (STATE & GREEKS) */}
          {payload && !splitView && primaryTab === "pulse" && (
            <div className="space-y-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/25 bg-[#070b14] px-4 py-3">
                <div className="max-w-2xl text-xs text-slate-300">
                  <strong className="text-sky-300">D-Pulse:</strong>{" "}
                  {stateMetricOptions.find((x) => x.id === stateMetric)?.plainHint}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stateMetricOptions
                    .filter((m) => m.enabled)
                    .map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setStateMetric(m.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          stateMetric === m.id
                            ? "bg-[#1d9bf0] text-white"
                            : "border border-white/10 bg-black/40 text-slate-300 hover:text-white"
                        }`}
                      >
                        <span className="hidden sm:inline">{m.label}</span>
                        <span className="sm:hidden">{m.short}</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex h-[580px] flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#070a10]">
                <div className="border-b border-white/[0.08] bg-[#0b0f17] px-3.5 py-2.5 text-xs font-bold text-white">
                  {stateMetricOptions.find((x) => x.id === stateMetric)?.label}
                </div>
                <div className="flex-1 overflow-hidden">
                  <StrikeProfileChart
                    strikes={payload.strikes}
                    spot={displaySpot}
                    majors={payload.majors}
                    metric={stateMetric}
                    basis={convAdditive}
                    multiplier={convMultiplier}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FLOW VELOCITY (ORDERFLOW) */}
          {payload && !splitView && primaryTab === "velocity" && (
            <div className="space-y-4 p-4">
              <OrderflowSubplots
                points={payload.intradayFlow}
                ticker={payload.ticker}
                futuresSymbol={payload.futures?.contract || payload.futures?.futuresSymbol}
                basis={convAdditive}
                multiplier={convMultiplier}
                showFutures={showFuturesOverlay}
                replayIndex={replayIndex}
              />

              {features?.maxChange !== false && (
                <div className="rounded-xl border border-white/[0.08] bg-[#070a10] p-4">
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-white">
                      Fastest Shifting Strikes (Max Change Lookbacks)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Click any lookback strike to arm a price alert
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {(
                      [
                        { label: "Current", val: payload.maxChange.current },
                        { label: "1 Min Ago", val: payload.maxChange.one },
                        { label: "5 Min Ago", val: payload.maxChange.five },
                        { label: "10 Min Ago", val: payload.maxChange.ten },
                        { label: "15 Min Ago", val: payload.maxChange.fifteen },
                        { label: "30 Min Ago", val: payload.maxChange.thirty },
                      ] as const
                    ).map((item) => {
                      const hasVal = item.val[0] > 0;
                      const strikeDisplay = hasVal
                        ? Number(toDisplayNumeric(item.val[0]).toFixed(2))
                        : null;
                      return (
                        <button
                          key={item.label}
                          disabled={!hasVal}
                          onClick={() =>
                            strikeDisplay && armAlertAtStrike(strikeDisplay)
                          }
                          className="rounded-xl border border-white/[0.07] bg-black/45 p-3 text-left font-mono tabular-nums transition hover:border-sky-500/40 hover:bg-white/[0.03] disabled:opacity-50"
                        >
                          <div className="text-[10px] text-slate-400">
                            {item.label}
                          </div>
                          <div className="mt-1 text-base font-bold text-white">
                            {strikeDisplay ? `@${strikeDisplay}` : "—"}
                          </div>
                          <div
                            className={`mt-0.5 text-xs font-semibold ${
                              !hasVal
                                ? "text-slate-500"
                                : item.val[1] >= 0
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {!hasVal
                              ? "No shift"
                              : `${item.val[1] >= 0 ? "+" : ""}${formatCompactNumber(item.val[1])}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MARKET RADAR */}
          {payload && !splitView && primaryTab === "radar" && (
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080b12] px-4 py-2.5 text-xs text-slate-300">
                <span>Tap any ticker card to open its full chart.</span>
                <span className="font-mono text-sky-300">
                  {radarItems.length} Symbols
                </span>
              </div>
              <div className="overflow-hidden rounded-xl border border-white/[0.08]">
                <MultiTickerGrid
                  items={radarItems}
                  activeTicker={ticker}
                  onSelectTicker={(sym) => {
                    setTicker(sym);
                    navigateTab("walls");
                  }}
                />
              </div>
            </div>
          )}
        </main>

        {/* RIGHT GEXBOT-STYLE CONTROL PANEL (Hidden in Split View so each split column uses its own controls) */}
        <AnimatePresence initial={false}>
          {!splitView && !sidebarCollapsed && (
            <React.Fragment key="right-sidebar-group">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSidebarCollapsed(true)}
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] min-[520px]:hidden"
              />
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-y-0 right-0 z-50 flex h-full shrink-0 overflow-hidden min-[520px]:static min-[520px]:z-auto min-[520px]:h-[calc(100vh-45px)]"
              >
                <div
                  role="separator"
                  aria-orientation="vertical"
                  title="Drag to resize sidebar (double-click to reset)"
                  onPointerDown={handleStartSidebarResize}
                  onDoubleClick={() => setSidebarWidth(256)}
                  className="hidden w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-[#060910] transition-colors hover:bg-sky-500/35 md:flex"
                >
                  <div className="h-8 w-0.5 rounded-full bg-white/15" />
                </div>
                <GexControlSidebar
                  ticker={ticker}
                  widthPx={sidebarWidth}
                  tickers={tickersList}
                  activeTab={primaryTab}
                  category={category}
                  payload={payload}
                  showFuturesOverlay={showFuturesOverlay}
                  barSource={barSource}
                  replayIndex={replayIndex}
                  isPlaying={isPlaying}
                  speed={playbackSpeed}
                  onChangeTab={navigateTab}
                  onChangeTicker={setTicker}
                  onToggleFutures={() => setShowFuturesOverlay((v) => !v)}
                  onChangeCategory={setCategory}
                  onToggleBarSource={() =>
                    setBarSource((m) => (m === "vol" ? "oi" : "vol"))
                  }
                  onOpenGuide={() => setGuideOpen(true)}
                  onOpenTools={() => setToolsOpen(true)}
                  replayOpen={replayOpen}
                  onOpenReplay={() => setReplayOpen((v) => !v)}
                  onJumpLive={handleJumpLive}
                  settings={settings}
                  historyDate={historyDate}
                />
              </motion.div>
            </React.Fragment>
          )}
        </AnimatePresence>
      </div>

      {/* Choose Tab to Split Menu (Fixed-positioned outside overflow-x-auto header so never clipped) */}
      {splitMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setSplitMenuOpen(false)}
          />
          <div
            role="menu"
            aria-label="Choose Tab to Split"
            style={
              splitMenuPos
                ? { left: splitMenuPos.left, top: splitMenuPos.top }
                : { left: 320, top: 52 }
            }
            className="fixed z-50 w-64 rounded-xl border border-white/15 bg-[#080c15] p-2.5 font-mono text-[11px] shadow-2xl"
          >
            {(() => {
              const currentModules: SplitModuleId[] =
                splitPanes.length >= 2
                  ? splitPanes.map((p) => p.module)
                  : [activeSplitSeed];
              const isMax = currentModules.length >= 3;
              const available = SPLIT_MODULE_META.filter(
                (m) => !currentModules.includes(m.id)
              );
              return (
                <>
                  <div className="mb-2 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    <span>
                      {isMax
                        ? "Max 3 Tabs Active"
                        : `Pick Tab #${currentModules.length + 1} to Split`}
                    </span>
                    <span className="text-sky-300">
                      {currentModules.length}/3
                    </span>
                  </div>

                  {!isMax ? (
                    <div className="space-y-1">
                      {available.map((m) => {
                        const ModIcon = m.icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleAddSplitTab(m.id)}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-200 transition hover:bg-white/[0.07] hover:text-white"
                          >
                            <span className="flex items-center gap-2 font-bold">
                              <ModIcon className="h-3.5 w-3.5 text-sky-400" />
                              {m.label}
                            </span>
                            <span className="text-[9px] text-emerald-300">
                              + Add
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-2 text-[10px] text-amber-200">
                      Maximum 3 split tabs allowed. Close any pane (×) to swap.
                    </div>
                  )}

                  {splitView && (
                    <div className="mt-2 border-t border-white/10 pt-2">
                      <button
                        type="button"
                        onClick={() => handleExitSplit(currentModules[0])}
                        className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-center text-[10px] font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
                      >
                        Reset to Single Tab
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </>
      )}

      {/* Unified Floating Draggable Replay Control (Works across all panes & tabs) */}
      <FloatingReplayBar
        open={replayOpen}
        onClose={() => setReplayOpen(false)}
        totalFrames={flowPoints.length}
        activeFrameIdx={
          replayIndex !== null && flowPoints.length > 0
            ? Math.max(0, Math.min(flowPoints.length - 1, replayIndex))
            : Math.max(0, flowPoints.length - 1)
        }
        isReplaying={replayIndex !== null}
        isPlaying={isPlaying}
        speed={playbackSpeed}
        timeStr={
          flowPoints[
            replayIndex !== null && flowPoints.length > 0
              ? Math.max(0, Math.min(flowPoints.length - 1, replayIndex))
              : Math.max(0, flowPoints.length - 1)
          ]?.timeLabel || "—"
        }
        onSelectReplayIndex={handleSelectReplayIndex}
        onTogglePlay={handleTogglePlay}
        onCycleSpeed={handleCycleSpeed}
        onJumpLive={handleJumpLive}
        onJumpLast30m={handleJumpLast30m}
      />
    </div>
  );
}
