/**
 * Background history recorder.
 *
 * The provider history endpoints are not available to our key (HTTP 403), so we
 * build our own history: every 30s during extended market hours we pull the
 * live feed for the featured tickers and append it to data/history/*.jsonl,
 * even when nobody has the terminal open.
 *
 * Only works on a long-running Node server (`next dev` / `next start`), not on
 * serverless hosts. Disable with GEXZORA_RECORDER=off.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.GEXZORA_RECORDER === "off") return;

  const g = globalThis as unknown as { __gexRecorder?: boolean };
  if (g.__gexRecorder) return; // survive hot reloads without duplicating timers
  g.__gexRecorder = true;

  const INTERVAL_MS = 30_000;
  const etParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const inSession = () => {
    const parts = etParts.formatToParts(new Date());
    const wd = parts.find((p) => p.type === "weekday")?.value ?? "";
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    if (wd === "Sat" || wd === "Sun") return false;
    const mins = hh * 60 + mm;
    return mins >= 4 * 60 && mins <= 20 * 60; // 04:00–20:00 ET
  };

  const tick = async () => {
    if (!inSession()) return;
    try {
      const [{ getAdminConfig }, { getGexData }, { recordSnapshotIfDue }] =
        await Promise.all([
          import("./lib/config-store"),
          import("./lib/gexbot-client"),
          import("./lib/history-store"),
        ]);
      const cfg = await getAdminConfig();
      if (cfg.maintenanceMode) return;
      const symbols = cfg.tickers
        .filter((t) => t.enabled && t.featured)
        .map((t) => t.symbol)
        .slice(0, 6);
      for (const sym of symbols) {
        try {
          const payload = await getGexData(sym, "classic", "zero");
          // Never record simulated data as "history"
          if (payload.source === "LIVE_GEXBOT") {
            await recordSnapshotIfDue(payload);
          }
        } catch {
          // skip this ticker this round
        }
      }
    } catch {
      // recorder must never crash the server
    }
  };

  setInterval(tick, INTERVAL_MS);
  setTimeout(tick, 5_000);
  console.log("[gexzora] background history recorder started (30s, 04:00–20:00 ET)");
}
