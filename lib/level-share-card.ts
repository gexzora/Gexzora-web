import type { GexTerminalPayload } from "./types";

function compactVal(v: number): string {
  const abs = Math.abs(v);
  const sign = v >= 0 ? "+" : "-";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}K`;
  return `${sign}${abs.toFixed(0)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

/** Play a subtle two-tone Web Audio chime when price touches a key gamma level */
export function playLevelChime(tone: "ceiling" | "floor" | "flip" = "flip") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs =
      tone === "ceiling"
        ? [587.33, 880]
        : tone === "floor"
        ? [440, 329.63]
        : [523.25, 659.25];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.3);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio context restrictions if browser blocks autoplay
  }
}

/** Generate and download a high-detail 1200x630 shareable PNG level snapshot card */
export function downloadLevelShareCard(
  payload: GexTerminalPayload,
  options?: { showFutures?: boolean; regimeLabel?: string }
) {
  if (typeof document === "undefined") return;
  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const useFutures = Boolean(options?.showFutures && payload.futures);
  const conv = (p: number) =>
    useFutures && payload.futures
      ? p * payload.futures.multiplier + payload.futures.additive
      : p;

  const spot = conv(payload.spot);
  const cw = conv(payload.majors.callWall);
  const zg = conv(payload.majors.zeroGamma);
  const pw = conv(payload.majors.putWall);
  const calm = spot >= zg;
  const regimeText =
    options?.regimeLabel || (calm ? "CALM MARKET (+γ)" : "FAST MARKET (−γ)");
  const symbolLabel =
    useFutures && payload.futures
      ? `${payload.ticker} → ${payload.futures.futuresSymbol}`
      : payload.ticker;

  // Deep obsidian background + subtle radial glow
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#03060d");
  bg.addColorStop(0.55, "#060b16");
  bg.addColorStop(1, "#040812");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(240, 140, 20, 240, 140, 460);
  glow.addColorStop(0, "rgba(29, 155, 240, 0.16)");
  glow.addColorStop(1, "rgba(29, 155, 240, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer card frame
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 20);
  ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top specular accent line
  const topLine = ctx.createLinearGradient(120, 28, width - 120, 28);
  topLine.addColorStop(0, "rgba(56,189,248,0)");
  topLine.addColorStop(0.5, "rgba(56,189,248,0.65)");
  topLine.addColorStop(1, "rgba(56,189,248,0)");
  ctx.strokeStyle = topLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 28);
  ctx.lineTo(width - 120, 28);
  ctx.stroke();

  // Brand emblem box (draws real /gexzora-logo.jpg when loaded, fallback to "G")
  const drawHeaderLogo = (logoImg?: HTMLImageElement | null) => {
    drawRoundedRect(ctx, 60, 55, 38, 38, 9);
    ctx.fillStyle = "rgba(29, 155, 240, 0.16)";
    ctx.fill();
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      drawRoundedRect(ctx, 60, 55, 38, 38, 9);
      ctx.clip();
      ctx.drawImage(logoImg, 60, 55, 38, 38);
      ctx.restore();
    } else {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 20px monospace";
      ctx.fillText("G", 72, 81);
    }
    drawRoundedRect(ctx, 60, 55, 38, 38, 9);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  drawHeaderLogo(null);

  // Header brand + subtitle
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 20px monospace";
  ctx.fillText("GEXZORA", 110, 75);
  ctx.fillStyle = "#64748b";
  ctx.font = "12px monospace";
  ctx.fillText("GAMMA STRUCTURE & DEALER POSITIONING", 110, 93);

  // Category pill + Regime pill
  const catText =
    payload.category === "one"
      ? "1DTE"
      : payload.category === "full"
      ? "FULL CHAIN"
      : "0DTE";
  drawRoundedRect(ctx, width - 410, 58, 92, 34, 8);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 13px monospace";
  ctx.fillText(catText, width - 384, 80);

  drawRoundedRect(ctx, width - 304, 58, 244, 34, 8);
  ctx.fillStyle = calm
    ? "rgba(16,185,129,0.14)"
    : "rgba(244,63,94,0.14)";
  ctx.fill();
  ctx.strokeStyle = calm
    ? "rgba(52,211,153,0.48)"
    : "rgba(251,113,133,0.48)";
  ctx.stroke();
  ctx.fillStyle = calm ? "#6ee7b7" : "#fda4af";
  ctx.font = "bold 13px monospace";
  ctx.fillText(regimeText, width - 284, 80);

  // Divider line under header
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 114);
  ctx.lineTo(width - 60, 114);
  ctx.stroke();

  // LEFT SIDE: Symbol, Spot, Net GEX & Distance to Flip
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(symbolLabel, 60, 174);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 48px monospace";
  ctx.fillText(spot.toFixed(2), 60, 232);

  // Compact stats row beside Spot
  const distZg = spot - zg;
  const distSign = distZg >= 0 ? "+" : "";
  drawRoundedRect(ctx, 320, 142, 370, 96, 12);
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px monospace";
  ctx.fillText("NET VOL GEX", 342, 168);
  ctx.fillText("VS. ZERO FLIP", 515, 168);

  ctx.fillStyle = payload.sumGexVol >= 0 ? "#34d399" : "#fb7185";
  ctx.font = "bold 24px monospace";
  ctx.fillText(compactVal(payload.sumGexVol), 342, 206);

  ctx.fillStyle = distZg >= 0 ? "#38bdf8" : "#fbbf24";
  ctx.font = "bold 22px monospace";
  ctx.fillText(`${distSign}${distZg.toFixed(2)} pts`, 515, 206);

  // 3 Key Level Cards (Ceiling, Flip, Floor)
  const cards = [
    {
      label: "CEILING (CW)",
      val: cw.toFixed(2),
      delta: `${cw - spot >= 0 ? "+" : ""}${(cw - spot).toFixed(2)} pts`,
      color: "#34d399",
      bg: "rgba(16,185,129,0.09)",
      border: "rgba(52,211,153,0.34)",
    },
    {
      label: "FLIP LINE (0γ)",
      val: zg.toFixed(2),
      delta: `${zg - spot >= 0 ? "+" : ""}${(zg - spot).toFixed(2)} pts`,
      color: "#fbbf24",
      bg: "rgba(245,158,11,0.09)",
      border: "rgba(251,191,36,0.34)",
    },
    {
      label: "FLOOR (PW)",
      val: pw.toFixed(2),
      delta: `${pw - spot >= 0 ? "+" : ""}${(pw - spot).toFixed(2)} pts`,
      color: "#fb7185",
      bg: "rgba(244,63,94,0.09)",
      border: "rgba(251,113,133,0.34)",
    },
  ];

  cards.forEach((c, idx) => {
    const cx = 60 + idx * 214;
    const cy = 266;
    const cwBox = 200;
    const chBox = 148;
    drawRoundedRect(ctx, cx, cy, cwBox, chBox, 12);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 12px monospace";
    ctx.fillText(c.label, cx + 16, cy + 32);

    ctx.fillStyle = c.color;
    ctx.font = "bold 30px monospace";
    ctx.fillText(c.val, cx + 16, cy + 82);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "13px monospace";
    ctx.fillText(c.delta, cx + 16, cy + 120);
  });

  // Plain-English takeaway box (bottom left)
  drawRoundedRect(ctx, 60, 434, 630, 88, 12);
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.stroke();

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 11px monospace";
  ctx.fillText("SESSION READOUT", 80, 460);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "15px sans-serif";
  const takeaway = calm
    ? `Above Flip (${zg.toFixed(2)}): Dealers cushion moves — watch ${cw.toFixed(2)} ceiling & ${pw.toFixed(2)} floor.`
    : `Below Flip (${zg.toFixed(2)}): Faster directional swings — momentum expands away from levels.`;
  ctx.fillText(takeaway, 80, 492);

  // RIGHT PANEL: Top 7 Strikes Gamma Ladder
  drawRoundedRect(ctx, 718, 142, 422, 380, 14);
  ctx.fillStyle = "rgba(4, 7, 14, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 12px monospace";
  ctx.fillText("TOP GAMMA STRIKE LADDER", 740, 172);
  ctx.fillStyle = "#38bdf8";
  ctx.fillText("NET GEX", 1064, 172);

  const topStrikes = [...payload.strikes]
    .sort((a, b) => Math.abs(b.netGexVol) - Math.abs(a.netGexVol))
    .slice(0, 7)
    .sort((a, b) => b.strike - a.strike);
  const maxAbs = Math.max(1, ...topStrikes.map((s) => Math.abs(s.netGexVol)));

  topStrikes.forEach((s, idx) => {
    const ry = 202 + idx * 44;
    const strikePrice = conv(s.strike);
    const val = s.netGexVol;
    const pos = val >= 0;
    const pct = Math.max(0.08, Math.abs(val) / maxAbs);

    // Highlight CW / PW / 0γ badge
    const isCw = Math.abs(s.strike - payload.majors.callWall) < 0.01;
    const isPw = Math.abs(s.strike - payload.majors.putWall) < 0.01;
    const isZg = Math.abs(s.strike - payload.majors.zeroGamma) < 0.01;

    ctx.fillStyle = isCw
      ? "#34d399"
      : isPw
      ? "#fb7185"
      : isZg
      ? "#fbbf24"
      : "#e2e8f0";
    ctx.font = "bold 14px monospace";
    ctx.fillText(strikePrice.toFixed(0), 740, ry + 14);

    // Bar track
    drawRoundedRect(ctx, 818, ry + 2, 224, 14, 5);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();

    // Bar fill
    drawRoundedRect(ctx, 818, ry + 2, Math.max(10, 224 * pct), 14, 5);
    ctx.fillStyle = pos ? "#10b981" : "#f43f5e";
    ctx.fill();

    // Value label
    ctx.fillStyle = pos ? "#6ee7b7" : "#fda4af";
    ctx.font = "bold 13px monospace";
    ctx.fillText(compactVal(val), 1054, ry + 14);
  });

  // Footer watermark
  ctx.fillStyle = "#64748b";
  ctx.font = "13px monospace";
  ctx.fillText(
    `Generated ${new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })} • gexzora`,
    60,
    height - 52
  );
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 13px monospace";
  ctx.fillText("Z-Gamma · D-Pulse · Velocity-X · Gexzora Glimpz", width - 446, height - 52);

  const triggerDownload = () => {
    const link = document.createElement("a");
    link.download = `gexzora-${payload.ticker.toLowerCase()}-levels.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const logo = new Image();
  logo.crossOrigin = "anonymous";
  logo.onload = () => {
    drawHeaderLogo(logo);
    triggerDownload();
  };
  logo.onerror = () => {
    triggerDownload();
  };
  logo.src = "/gexzora-logo.jpg";
}
