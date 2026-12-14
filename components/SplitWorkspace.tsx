"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Gauge,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import type {
  GexCategory,
  GexPackage,
  GexTerminalPayload,
  TickerConfig,
} from "@/lib/types";
import type { ClassicSettings } from "@/lib/classic-settings";
import { buildMonitorModel, buildPlainSummary, fmtLevel } from "@/lib/monitor-logic";
import UnifiedGexCanvas from "./UnifiedGexCanvas";
import StrikeProfileChart, { type StrikeMetricView } from "./StrikeProfileChart";
import OrderflowSubplots from "./OrderflowSubplots";
import MultiTickerGrid, { type RadarTickerItem } from "./MultiTickerGrid";

export type SplitModuleId = "walls" | "pulse" | "velocity" | "monitor" | "radar";

export interface SplitPaneConfig {
  id: string;
  module: SplitModuleId;
  ticker: string;
  category: GexCategory;
  showFutures: boolean;
  barSource: "vol" | "oi";
  showPriors: boolean;
  stateMetric: StrikeMetricView;
  pulseView: "ladder" | "table";
}

export const SPLIT_MODULE_META: {
  id: SplitModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "walls", label: "Z-Gamma", icon: BarChart3 },
  { id: "pulse", label: "D-Pulse", icon: Layers },
  { id: "velocity", label: "Velocity-X", icon: Activity },
  { id: "monitor", label: "Gexzora Glimpz", icon: Gauge },
  { id: "radar", label: "Market Radar", icon: LayoutGrid },
];

interface SplitWorkspaceProps {
  panes: SplitPaneConfig[];
  tickers: TickerConfig[];
  pollSeconds: number;
  autoRefresh: boolean;
  replayIndex: number | null;
  isPlaying: boolean;
  historyDate: string | null;
  availableDates: string[];
  historyLoading: boolean;
  onChangeHistoryDate: (d: string | null) => void;
  onUpdatePane: (slotIdx: number, patch: Partial<SplitPaneConfig>) => void;
  onClosePane: (slotIdx: number) => void;
  onOpenGuide: () => void;
  settings: ClassicSettings;
  onChangeSettings: (patch: Partial<ClassicSettings>) => void;
  onResetSettings: () => void;
  marketLabel: string | null;
  features?: {
    dex?: boolean;
    vanna?: boolean;
    charm?: boolean;
  };
  onReportMaxFrames?: (count: number) => void;
}

function pkgForModule(mod: SplitModuleId): GexPackage {
  if (mod === "pulse") return "state";
  if (mod === "velocity") return "orderflow";
  return "classic";
}

function IndependentSplitPane({
  pane,
  slotIdx,
  isMax,
  tickers,
  pollSeconds,
  autoRefresh,
  replayIndex,
  isPlaying,
  historyDate,
  availableDates,
  historyLoading,
  onChangeHistoryDate,
  onUpdatePane,
  onToggleMax,
  onClosePane,
  onOpenGuide,
  settings,
  onChangeSettings,
  onResetSettings,
  marketLabel,
  features,
  onReportFrames,
}: {
  pane: SplitPaneConfig;
  slotIdx: number;
  isMax: boolean;
  tickers: TickerConfig[];
  pollSeconds: number;
  autoRefresh: boolean;
  replayIndex: number | null;
  isPlaying: boolean;
  historyDate: string | null;
  availableDates: string[];
  historyLoading: boolean;
  onChangeHistoryDate: (d: string | null) => void;
  onUpdatePane: (patch: Partial<SplitPaneConfig>) => void;
  onToggleMax: () => void;
  onClosePane: () => void;
  onOpenGuide: () => void;
  settings: ClassicSettings;
  onChangeSettings: (patch: Partial<ClassicSettings>) => void;
  onResetSettings: () => void;
  marketLabel: string | null;
  features?: { dex?: boolean; vanna?: boolean; charm?: boolean };
  onReportFrames?: (count: number) => void;
}) {
  const [payload, setPayload] = useState<GexTerminalPayload | null>(null);
  const [radarItems, setRadarItems] = useState<RadarTickerItem[]>([]);
  const inFlightRef = useRef(false);

  const pkg = pkgForModule(pane.module);

  const loadPaneData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      if (pane.module === "radar") {
        const res = await fetch(
          `/api/gex/radar?pkg=classic&category=${pane.category}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const d = await res.json();
          setRadarItems(d.items || []);
        }
      }
      const res = await fetch(
        `/api/gex?ticker=${encodeURIComponent(pane.ticker)}&pkg=${pkg}&category=${pane.category}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const d = await res.json();
        if (d.payload) {
          setPayload(d.payload);
          onReportFrames?.(d.payload.intradayFlow?.length ?? 0);
        }
      }
    } catch {
      // ignore transient network errors per pane
    } finally {
      inFlightRef.current = false;
    }
  }, [pane.ticker, pane.category, pane.module, pkg, onReportFrames]);

  useEffect(() => {
    loadPaneData();
  }, [loadPaneData]);

  useEffect(() => {
    if (!autoRefresh || replayIndex !== null || isPlaying || historyDate) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ms = Math.max(1, pollSeconds) * 1000;
    const tick = async () => {
      await loadPaneData();
      if (!cancelled) timer = setTimeout(tick, ms);
    };
    timer = setTimeout(tick, ms);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [autoRefresh, replayIndex, isPlaying, historyDate, pollSeconds, loadPaneData]);

  const flowPoints = payload?.intradayFlow || [];
  const activePoint =
    replayIndex !== null && flowPoints.length
      ? flowPoints[Math.max(0, Math.min(flowPoints.length - 1, replayIndex))]
      : undefined;
  const displaySpot = activePoint
    ? activePoint.close ?? activePoint.spot
    : payload?.spot ?? 0;

  const hasFutures = Boolean(payload?.futures);
  const convMultiplier =
    pane.showFutures && payload?.futures ? payload.futures.multiplier : 1;
  const convAdditive =
    pane.showFutures && payload?.futures ? payload.futures.additive : 0;

  const monitorConv = useMemo(
    () => (p: number) =>
      pane.showFutures && payload?.futures
        ? p * payload.futures.multiplier + payload.futures.additive
        : p,
    [pane.showFutures, payload?.futures]
  );

  const monitorModel = useMemo(
    () => (payload ? buildMonitorModel(payload, monitorConv) : null),
    [payload, monitorConv]
  );
  const monitorPlain = useMemo(
    () => (monitorModel ? buildPlainSummary(monitorModel) : null),
    [monitorModel]
  );

  const meta =
    SPLIT_MODULE_META.find((m) => m.id === pane.module) || SPLIT_MODULE_META[0];
  const Icon = meta.icon;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#04060b]">
      {/* Independent Per-Pane Toolbar Header (uniform fixed single-line height across all columns) */}
      <div className="flex h-9 shrink-0 flex-nowrap items-center justify-between gap-1.5 border-b border-white/[0.08] bg-[#080c15] px-2 font-mono text-[10px]">
        <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar">
          <Icon className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <select
            value={pane.module}
            aria-label={`Pane ${slotIdx + 1} module`}
            onChange={(e) =>
              onUpdatePane({ module: e.target.value as SplitModuleId })
            }
            className="shrink-0 rounded border border-white/10 bg-[#0b101b] px-1.5 py-0.5 text-[10px] font-bold text-white focus:border-sky-400 focus:outline-none"
          >
            {SPLIT_MODULE_META.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          {pane.module !== "radar" && (
            <>
              <select
                value={pane.ticker}
                aria-label={`Pane ${slotIdx + 1} ticker`}
                onChange={(e) => onUpdatePane({ ticker: e.target.value })}
                className="shrink-0 rounded border border-white/10 bg-[#0b101b] px-1.5 py-0.5 text-[10px] font-bold text-sky-300 focus:border-sky-400 focus:outline-none"
              >
                {(tickers.length
                  ? tickers
                  : [{ symbol: pane.ticker } as TickerConfig]
                ).map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>

              <select
                value={pane.category}
                aria-label={`Pane ${slotIdx + 1} expiration`}
                onChange={(e) =>
                  onUpdatePane({ category: e.target.value as GexCategory })
                }
                className="shrink-0 rounded border border-white/10 bg-[#0b101b] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 focus:border-sky-400 focus:outline-none"
              >
                <option value="zero">0DTE</option>
                <option value="one">1DTE</option>
                <option value="full">Full</option>
              </select>

              {hasFutures && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePane({ showFutures: !pane.showFutures })
                  }
                  title="Convert levels to futures contract"
                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    pane.showFutures
                      ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
                      : "border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  {payload?.futures?.futuresSymbol || "Conv"}
                </button>
              )}
            </>
          )}

          {replayIndex !== null && (
            <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
              REPLAY
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {pane.module === "pulse" &&
            (
              [
                { id: "net_gex", label: "γ", on: true },
                { id: "dex", label: "Δ", on: features?.dex ?? true },
                { id: "vanna", label: "V", on: features?.vanna ?? true },
                { id: "charm", label: "C", on: features?.charm ?? true },
              ] as const
            )
              .filter((x) => x.on)
              .map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => onUpdatePane({ stateMetric: x.id })}
                  className={`rounded px-1.5 py-0.5 font-bold ${
                    pane.stateMetric === x.id
                      ? "bg-[#1d9bf0] text-white"
                      : "border border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  {x.label}
                </button>
              ))}

          <button
            type="button"
            onClick={onToggleMax}
            title={isMax ? "Restore split columns" : "Maximize this pane"}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            {isMax ? (
              <Minimize2 className="h-3 w-3 text-sky-400" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )}
          </button>
          <button
            type="button"
            onClick={onClosePane}
            title="Close pane"
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Pane Content */}
      <div
        className={`min-h-0 flex-1 ${
          pane.module === "walls" || pane.module === "pulse"
            ? "flex flex-col overflow-hidden"
            : "overflow-y-auto"
        }`}
      >
        {!payload ? (
          <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
            Loading {pane.ticker} ({meta.label})…
          </div>
        ) : (
          <>
            {pane.module === "walls" && (
              <div className="min-h-0 flex-1">
                <UnifiedGexCanvas
                  ticker={payload.ticker}
                  spot={displaySpot}
                  majors={payload.majors}
                  strikes={payload.strikes}
                  points={payload.intradayFlow}
                  futures={payload.futures}
                  showFuturesOverlay={pane.showFutures}
                  barSource={pane.barSource}
                  showPriors={pane.showPriors}
                  replayIndex={replayIndex}
                  sidebarCollapsed={true}
                  onToggleSidebar={() => {}}
                  onToggleBarSource={() =>
                    onUpdatePane({
                      barSource: pane.barSource === "vol" ? "oi" : "vol",
                    })
                  }
                  onTogglePriors={() =>
                    onUpdatePane({ showPriors: !pane.showPriors })
                  }
                  onOpenGuide={onOpenGuide}
                  settings={settings}
                  onChangeSettings={onChangeSettings}
                  onResetSettings={onResetSettings}
                  updatedAt={payload.timestamp}
                  marketLabel={marketLabel}
                  historyDate={historyDate}
                  availableDates={availableDates}
                  historyLoading={historyLoading}
                  onChangeHistoryDate={onChangeHistoryDate}
                />
              </div>
            )}

            {pane.module === "pulse" && (
              <div className="min-h-0 flex-1">
                <StrikeProfileChart
                  strikes={payload.strikes}
                  spot={displaySpot}
                  majors={payload.majors}
                  metric={pane.stateMetric}
                  basis={convAdditive}
                  multiplier={convMultiplier}
                />
              </div>
            )}

            {pane.module === "velocity" && (
              <div className="p-2.5">
                <OrderflowSubplots
                  points={payload.intradayFlow}
                  ticker={payload.ticker}
                  futuresSymbol={
                    payload.futures?.contract || payload.futures?.futuresSymbol
                  }
                  basis={convAdditive}
                  multiplier={convMultiplier}
                  showFutures={pane.showFutures}
                  replayIndex={replayIndex}
                />
              </div>
            )}

            {pane.module === "monitor" && monitorModel && monitorPlain && (
              <div className="space-y-3 p-3 font-sans text-xs">
                <div
                  className={`rounded-xl border px-3 py-2 ${
                    monitorPlain.tone === "calm"
                      ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                      : monitorPlain.tone === "fast"
                      ? "border-rose-500/35 bg-rose-500/[0.08]"
                      : "border-slate-500/30 bg-slate-500/[0.08]"
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold uppercase text-white">
                    {monitorModel.regime.state} (
                    {monitorModel.regime.conviction})
                  </span>
                  <div className="mt-0.5 text-slate-200">
                    {monitorPlain.action}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="rounded-lg border border-white/[0.08] bg-[#080c15] p-2">
                    <div className="text-[9px] text-slate-400">SPOT</div>
                    <div className="font-bold text-cyan-300">
                      {fmtLevel(monitorModel.regime.spot)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#080c15] p-2">
                    <div className="text-[9px] text-slate-400">ZERO γ</div>
                    <div className="font-bold text-amber-300">
                      {fmtLevel(monitorModel.regime.zeroGamma)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#080c15] p-2">
                    <div className="text-[9px] text-slate-400">FLOW</div>
                    <div className="font-bold text-emerald-300">
                      {monitorModel.flow.signal}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {pane.module === "radar" && (
              <MultiTickerGrid
                items={radarItems}
                activeTicker={pane.ticker}
                onSelectTicker={(sym) =>
                  onUpdatePane({ ticker: sym, module: "walls" })
                }
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function SplitWorkspace({
  panes,
  tickers,
  pollSeconds,
  autoRefresh,
  replayIndex,
  isPlaying,
  historyDate,
  availableDates,
  historyLoading,
  onChangeHistoryDate,
  onUpdatePane,
  onClosePane,
  onOpenGuide,
  settings,
  onChangeSettings,
  onResetSettings,
  marketLabel,
  features,
  onReportMaxFrames,
}: SplitWorkspaceProps) {
  const [colWidths, setColWidths] = useState<number[]>([50, 50]);
  const [maximizedSlot, setMaximizedSlot] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (panes.length === 2) setColWidths([50, 50]);
    else if (panes.length >= 3) setColWidths([34, 33, 33]);
  }, [panes.length]);

  const startVerticalDividerDrag = (
    dividerIdx: number,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.button !== 0 || !containerRef.current) return;
    e.preventDefault();
    const dividerCount = Math.max(0, Math.min(3, panes.length) - 1);
    const totalW = containerRef.current.getBoundingClientRect().width - dividerCount * 6;
    if (totalW <= 0) return;
    const startX = e.clientX;
    const startWidths = [...colWidths];

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / totalW) * 100;
      const a = startWidths[dividerIdx] ?? 33;
      const b = startWidths[dividerIdx + 1] ?? 33;
      const minPct = 20;
      const clampedA = Math.max(minPct, Math.min(a + b - minPct, a + dxPct));
      const clampedB = a + b - clampedA;
      const next = [...startWidths];
      next[dividerIdx] = Math.round(clampedA * 10) / 10;
      next[dividerIdx + 1] = Math.round(clampedB * 10) / 10;
      setColWidths(next);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (maximizedSlot !== null && panes[maximizedSlot]) {
    const p = panes[maximizedSlot];
    return (
      <div ref={containerRef} className="h-[calc(100vh-45px)] w-full">
        <IndependentSplitPane
          pane={p}
          slotIdx={maximizedSlot}
          isMax={true}
          tickers={tickers}
          pollSeconds={pollSeconds}
          autoRefresh={autoRefresh}
          replayIndex={replayIndex}
          isPlaying={isPlaying}
          historyDate={historyDate}
          availableDates={availableDates}
          historyLoading={historyLoading}
          onChangeHistoryDate={onChangeHistoryDate}
          onUpdatePane={(patch) => onUpdatePane(maximizedSlot, patch)}
          onToggleMax={() => setMaximizedSlot(null)}
          onClosePane={() => {
            setMaximizedSlot(null);
            onClosePane(maximizedSlot);
          }}
          onOpenGuide={onOpenGuide}
          settings={settings}
          onChangeSettings={onChangeSettings}
          onResetSettings={onResetSettings}
          marketLabel={marketLabel}
          features={features}
          onReportFrames={onReportMaxFrames}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex h-[calc(100vh-45px)] flex-col overflow-y-auto md:flex-row md:overflow-hidden"
    >
      {panes.slice(0, 3).map((pane, idx) => {
        const wPct =
          colWidths[idx] ?? Math.round((100 / Math.max(1, panes.length)) * 10) / 10;
        return (
          <React.Fragment key={pane.id}>
            {idx > 0 && (
              <div
                role="separator"
                aria-orientation="vertical"
                title="Drag to resize vertical split column"
                onPointerDown={(e) => startVerticalDividerDrag(idx - 1, e)}
                className="hidden w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-[#060910] transition-colors hover:bg-sky-500/40 md:flex"
              >
                <div className="h-8 w-0.5 rounded-full bg-white/15" />
              </div>
            )}
            <div
              style={{ "--col-grow": wPct } as React.CSSProperties}
              className="min-h-[420px] w-full shrink-0 border-b border-white/[0.08] md:h-full md:min-h-0 md:min-w-0 md:w-auto md:[flex:var(--col-grow)_1_0%] md:border-b-0"
            >
              <IndependentSplitPane
                pane={pane}
                slotIdx={idx}
                isMax={false}
                tickers={tickers}
                pollSeconds={pollSeconds}
                autoRefresh={autoRefresh}
                replayIndex={replayIndex}
                isPlaying={isPlaying}
                historyDate={historyDate}
                availableDates={availableDates}
                historyLoading={historyLoading}
                onChangeHistoryDate={onChangeHistoryDate}
                onUpdatePane={(patch) => onUpdatePane(idx, patch)}
                onToggleMax={() => setMaximizedSlot(idx)}
                onClosePane={() => onClosePane(idx)}
                onOpenGuide={onOpenGuide}
                settings={settings}
                onChangeSettings={onChangeSettings}
                onResetSettings={onResetSettings}
                marketLabel={marketLabel}
                features={features}
                onReportFrames={idx === 0 ? onReportMaxFrames : undefined}
              />
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
