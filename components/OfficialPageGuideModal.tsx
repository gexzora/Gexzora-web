"use client";

import React, { useEffect } from "react";
import { BookOpen, X } from "lucide-react";
import type { FuturesConversion, GexTerminalPayload } from "@/lib/types";

interface OfficialPageGuideModalProps {
  open: boolean;
  onClose: () => void;
  ticker: string;
  payload: GexTerminalPayload | null;
  futures?: FuturesConversion;
  showFuturesOverlay: boolean;
}

function Block({
  emoji,
  title,
  children,
}: {
  emoji: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
      <h3 className="mb-1.5 text-[15px] font-semibold text-white">
        <span className="mr-2">{emoji}</span>
        {title}
      </h3>
      <div className="space-y-1.5 text-[13.5px] leading-relaxed text-slate-300">
        {children}
      </div>
    </section>
  );
}

const Eg = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-lg border-l-2 border-sky-400/70 bg-sky-400/[0.07] px-3 py-2 text-[13px] text-sky-100">
    <span className="mr-1.5 font-semibold text-sky-300">Example:</span>
    {children}
  </div>
);

export default function OfficialPageGuideModal({
  open,
  onClose,
  ticker,
  payload,
  futures,
  showFuturesOverlay,
}: OfficialPageGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const conv = (p: number) =>
    showFuturesOverlay && futures ? p * futures.multiplier + futures.additive : p;
  const f = (p: number) =>
    conv(p).toLocaleString("en-US", { maximumFractionDigits: 2 });

  const sym =
    showFuturesOverlay && futures ? futures.futuresSymbol : ticker;
  const hasLive = !!payload;
  const spot = payload ? f(payload.spot) : "7,045";
  const zg = payload ? f(payload.majors.zeroGamma) : "7,198";
  const cw = payload ? f(payload.majors.callWall) : "7,200";
  const pw = payload ? f(payload.majors.putWall) : "7,045";
  const above = payload ? payload.spot >= payload.majors.zeroGamma : false;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="my-6 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0b0e14] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-white">
              <BookOpen className="h-5 w-5 text-emerald-400" />
              How to read this chart — in plain words
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              No finance degree needed. 2-minute read.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <Block emoji="💡" title="The big idea">
            <p>
              Big options traders (called <strong className="text-white">dealers</strong>)
              have to buy and sell the stock market to protect themselves. Where
              price sits decides if their buying/selling{" "}
              <strong className="text-emerald-300">calms</strong> the market or{" "}
              <strong className="text-rose-300">speeds it up</strong>. This chart
              shows you that.
            </p>
            <Eg>
              Think of a car with shock absorbers. On a smooth road (calm
              market) the car barely bounces. Without shock absorbers (fast
              market) every bump throws it around.
            </Eg>
          </Block>

          <Block emoji="📈" title="What you are looking at">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-white">Candles / line</strong> — the
                price moving through the day (time runs left to right).
              </li>
              <li>
                <strong className="text-emerald-300">Green bars</strong> and{" "}
                <strong className="text-rose-300">red bars</strong> — how much
                dealer pressure sits at each price. Longer bar = stronger.
              </li>
              <li>
                <strong className="text-green-400">Green dashed line = Ceiling</strong>{" "}
                (call wall). Price often stalls here.
              </li>
              <li>
                <strong className="text-rose-400">Red dashed line = Floor</strong>{" "}
                (put wall). Price often bounces here.
              </li>
              <li>
                <strong className="text-yellow-400">Yellow dashed line = Flip line</strong>{" "}
                (zero gamma). Decides calm vs fast.
              </li>
              <li>
                <strong className="text-cyan-300">Cyan line</strong> — price
                right now.
              </li>
            </ul>
            <Eg>
              {hasLive ? "Right now, " : "Imagine "}
              {sym} is at <strong>{spot}</strong>. Ceiling <strong>{cw}</strong>,
              floor <strong>{pw}</strong>, flip line <strong>{zg}</strong>.
              {above
                ? " Price is above the flip line, so expect a calm, range-bound day: sell near the ceiling, buy near the floor."
                : " Price is below the flip line, so expect faster, trending moves: don't try to catch every bounce."}
            </Eg>
          </Block>

          <Block emoji="🌤️" title="Calm market vs Fast market">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-emerald-500/10 p-3">
                <div className="font-semibold text-emerald-300">
                  Price ABOVE flip line = Calm
                </div>
                <p className="text-[13px]">
                  Moves get dampened. Price tends to bounce between floor and
                  ceiling. Patience wins.
                </p>
              </div>
              <div className="rounded-lg bg-rose-500/10 p-3">
                <div className="font-semibold text-rose-300">
                  Price BELOW flip line = Fast
                </div>
                <p className="text-[13px]">
                  Moves get amplified. A drop can keep dropping. Don't fight
                  the direction.
                </p>
              </div>
            </div>
          </Block>

          <Block emoji="🔁" title="Volume vs Open Interest (the “Bars” switch)">
            <p>
              Use the <strong className="text-white">Bars: Volume | Open Int.</strong>{" "}
              switch above the chart.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-emerald-300">Volume</strong> = trades
                happening <em>today</em>. Live and fast-changing.
              </li>
              <li>
                <strong className="text-amber-300">Open Interest (OI)</strong> =
                bets that were already open <em>before</em> today. Steadier —
                shows the "background" levels.
              </li>
            </ul>
            <Eg>
              Volume is like today's crowd at a shop; Open Interest is everyone
              who already has an order waiting. In the morning (little volume)
              OI is more useful; later in the day Volume tells you what's
              happening now.
            </Eg>
          </Block>

          <Block emoji="🕯️" title="Candles vs Line">
            <p>
              <strong className="text-white">Candles</strong> show open, high,
              low and close for each minute — good detail. A{" "}
              <strong className="text-white">Line</strong> only joins the closing
              prices — cleaner if you just want the trend. Switch any time with
              the <strong className="text-white">Chart</strong> switch.
            </p>
          </Block>

          <Block emoji="📅" title="Looking at a past day">
            <p>
              Click the calendar box above the chart and pick a date (or tap a
              quick date chip). You can then press play on the right panel to
              replay that day. Press <strong className="text-emerald-300">LIVE</strong> to
              come back.
            </p>
            <Eg>
              Past days only exist for dates this terminal was open and
              recording. If a date is empty, it simply wasn't recorded — nothing
              is made up.
            </Eg>
          </Block>

          <Block emoji="🔄" title="Futures conversion (NQ / ES)">
            <p>
              Index levels and futures prices differ by a small amount. Press{" "}
              <strong className="text-white">future conv</strong> in the right
              panel to see every level in futures price, so you can type it
              straight into your trading platform.
            </p>
            <Eg>
              Index shows 26,000 → NQ futures may be 26,023. Same level, just a
              different price tag.
            </Eg>
          </Block>

          <Block emoji="🧭" title="Cheat sheet">
            <div className="overflow-hidden rounded-lg border border-white/10 text-[13px]">
              {[
                ["Price above flip line", "Calm", "Fade the edges, take profits near walls"],
                ["Price below flip line", "Fast", "Trade with the move, don't catch falling knives"],
                ["Price near a green ceiling", "Likely to stall", "Be careful buying; consider selling"],
                ["Price near a red floor", "Likely to bounce", "Be careful selling; consider buying"],
                ["Price right on the yellow line", "Unclear", "Wait for a clear break"],
              ].map(([a, b, c], i) => (
                <div
                  key={a}
                  className={`grid grid-cols-3 gap-2 px-3 py-2 ${
                    i % 2 ? "bg-white/[0.02]" : ""
                  }`}
                >
                  <span className="text-white">{a}</span>
                  <span className="text-sky-300">{b}</span>
                  <span className="text-slate-300">{c}</span>
                </div>
              ))}
            </div>
          </Block>

          <Block emoji="🎛️" title="Simple vs Advanced">
            <p>
              <strong className="text-white">Simple</strong> hides the extra
              buttons and writes a one-line summary above the chart.{" "}
              <strong className="text-white">Advanced</strong> adds strike
              details, prior-day dots, and more tools. Switch anytime.
            </p>
          </Block>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:brightness-110"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
