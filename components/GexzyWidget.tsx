"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Send, Sparkles, X } from "lucide-react";

interface ChatLink {
  label: string;
  href: string;
  external?: boolean;
}

interface ChatMessage {
  id: string;
  sender: "gexzy" | "user";
  text: string;
  links?: ChatLink[];
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "gexzy",
  text: "Hi! I'm Gexzy, your GEXZORA guide. Ask me anything about our Web Platform, ATAS / NinjaTrader 8 / TradingView indicators, pricing, or setup!",
  links: [
    { label: "Try Free Demo", href: "/classic" },
    { label: "View Pricing", href: "/#pricing" },
  ],
};

const QUICK_QUESTIONS = [
  "What is GEXZORA?",
  "Pricing & Free Demo",
  "ATAS vs NT8 Indicators",
  "Do I need a data feed?",
  "How to install?",
  "Discord & Telegram",
];

function getGexzyReply(rawInput: string): {
  text: string;
  links?: ChatLink[];
} {
  const q = rawInput.toLowerCase();

  if (
    q.includes("price") ||
    q.includes("cost") ||
    q.includes("plan") ||
    q.includes("free") ||
    q.includes("demo") ||
    q.includes("trial") ||
    q.includes("month") ||
    q.includes("year") ||
    q.includes("cancel")
  ) {
    return {
      text: "You can try the Web Platform free in Demo mode with no sign-in required! Paid Web plans start at $49/mo (or 20% off yearly). Standalone Indicator packages start at $29/mo for ATAS, $35/mo for NinjaTrader 8, and $19/mo for TradingView — cancel anytime.",
      links: [
        { label: "Compare Plans", href: "/#pricing" },
        { label: "Try Free Demo", href: "/classic" },
      ],
    };
  }

  if (
    q.includes("atas") ||
    q.includes("nt8") ||
    q.includes("ninja") ||
    q.includes("tradingview") ||
    q.includes("indicator") ||
    q.includes("footprint") ||
    q.includes("orderflow") ||
    q.includes("mbo") ||
    q.includes("profile")
  ) {
    return {
      text: "Our Indicators Marketplace is organized into ATAS (.dll), NinjaTrader 8 (NinjaScript), and TradingView (Pine v5). Modules are split cleanly into Orderflow (Footprint, Big Trades, CVD), VP & MP (TPO), and MBO & Liquidity. Native GEX Add-Ons & Automated Algos are coming soon!",
      links: [
        { label: "ATAS", href: "/indicators/atas" },
        { label: "NinjaTrader 8", href: "/indicators/ninjatrader-8" },
        { label: "TradingView", href: "/indicators/tradingview" },
      ],
    };
  }

  if (
    q.includes("install") ||
    q.includes("setup") ||
    q.includes("mac") ||
    q.includes("windows") ||
    q.includes("how to")
  ) {
    return {
      text: "Setup takes under 5 minutes! The GEXZORA Web Platform runs in any Mac or Windows browser with zero install. For ATAS (.dll) and NinjaTrader 8 (.zip), each product page includes step-by-step import instructions.",
      links: [
        { label: "Documentation", href: "/docs" },
        { label: "Indicators Hub", href: "/indicators" },
      ],
    };
  }

  if (
    q.includes("feed") ||
    q.includes("opra") ||
    q.includes("data") ||
    q.includes("futures") ||
    q.includes("es") ||
    q.includes("nq")
  ) {
    return {
      text: "No separate OPRA options data feed is required! GEXZORA includes built-in options gamma levels and automatic SPX→ES & NDX→NQ futures basis conversion right out of the box.",
      links: [
        { label: "ES/NQ Basis Bridge", href: "/indicators#bridge" },
        { label: "Open Z-Gamma", href: "/classic" },
      ],
    };
  }

  if (
    q.includes("algo") ||
    q.includes("strategy") ||
    q.includes("strategies") ||
    q.includes("soon")
  ) {
    return {
      text: "Automated Strategies / Algos and native GEX indicator add-ons are next on our roadmap! Today you can trade live GEX structure on the Web Platform while using our Orderflow, VP/MP, and MBO indicators on desktop.",
      links: [
        { label: "Strategies Roadmap", href: "/indicators/strategies" },
        { label: "Open Z-Gamma", href: "/classic" },
      ],
    };
  }

  if (
    q.includes("discord") ||
    q.includes("telegram") ||
    q.includes("social") ||
    q.includes("contact") ||
    q.includes("support") ||
    q.includes("youtube") ||
    q.includes("insta")
  ) {
    return {
      text: "Our community and support team are active daily on Discord and Telegram — jump in anytime!",
      links: [
        { label: "Discord", href: "https://discord.gg/d6FBYB33e", external: true },
        { label: "Telegram", href: "https://t.me/+eFbiDa9LgmAxMmRl", external: true },
        { label: "YouTube", href: "https://www.youtube.com/@Gexzora", external: true },
      ],
    };
  }

  if (
    q.includes("z-gamma") ||
    q.includes("d-pulse") ||
    q.includes("velocity") ||
    q.includes("glimpz") ||
    q.includes("platform") ||
    q.includes("what is gexzora") ||
    q.includes("hello") ||
    q.includes("hi") ||
    q.includes("hey")
  ) {
    return {
      text: "GEXZORA gives you two clean tools: (1) our Web Platform — Z-Gamma (ceilings & floors), D-Pulse (dealer Greeks), Velocity-X (hedging speed), and Gexzora Glimpz (10-second regime read) — plus (2) native indicators for ATAS, NinjaTrader 8, and TradingView.",
      links: [
        { label: "Open Z-Gamma", href: "/classic" },
        { label: "Open Gexzora Glimpz", href: "/monitor" },
        { label: "Indicators", href: "/indicators" },
      ],
    };
  }

  return {
    text: "I can help with GEXZORA Web Platform (Z-Gamma, D-Pulse, Velocity-X, Gexzora Glimpz), ATAS / NT8 / TradingView indicators, pricing, setup, or community links. Tap any quick topic below or explore our Docs!",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Pricing", href: "/#pricing" },
    ],
  };
}

let cachedTransparentPerchUrl: string | null = null;
let perchPromise: Promise<string> | null = null;

function loadTransparentPerch(): Promise<string> {
  if (cachedTransparentPerchUrl) return Promise.resolve(cachedTransparentPerchUrl);
  if (perchPromise) return perchPromise;
  perchPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = 280;
        const h = 280;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("/gexzy-perch.jpg");
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isBackdrop = (idx: number) => {
          const p = idx * 4;
          return data[p] < 30 && data[p + 1] < 36 && data[p + 2] < 48;
        };

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          if (isBackdrop(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          pushIfBg(x + 1, y);
          pushIfBg(x - 1, y);
          pushIfBg(x, y + 1);
          pushIfBg(x, y - 1);
        }

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            if (
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w]
            ) {
              const p = idx * 4;
              const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
              if (lum < 45) data[p + 3] = Math.min(data[p + 3], 150);
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const url = canvas.toDataURL("image/png");
        cachedTransparentPerchUrl = url;
        resolve(url);
      } catch {
        resolve("/gexzy-perch.jpg");
      }
    };
    img.onerror = () => resolve("/gexzy-perch.jpg");
    img.src = "/gexzy-perch.jpg";
  });
  return perchPromise;
}

/** Transparent-background 3D Gexzy genie sprite resting her hands on the chatbox edge */
function GexzyGeniePerch({ speaking }: { speaking: boolean }) {
  const [srcUrl, setSrcUrl] = useState<string | null>(cachedTransparentPerchUrl);

  useEffect(() => {
    let active = true;
    loadTransparentPerch().then((url) => {
      if (active) setSrcUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!srcUrl) return null;

  return (
    <motion.div
      aria-hidden="true"
      initial={{ y: 150, x: 48, scale: 0.2, opacity: 0 }}
      animate={{ y: 0, x: 0, scale: 1, opacity: 1 }}
      exit={{ y: 110, x: 32, scale: 0.25, opacity: 0 }}
      transition={{ duration: 1.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute -top-[122px] left-2 z-20 h-[138px] w-[138px]"
    >
      <motion.img
        src={srcUrl}
        alt="Gexzy perched on top of chatbox"
        animate={
          speaking
            ? { y: [0, -4, 0], rotate: [0, 1.5, -1.5, 0] }
            : { y: [0, -2.5, 0] }
        }
        transition={{
          duration: speaking ? 0.95 : 3.4,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="h-full w-full object-contain drop-shadow-[0_10px_22px_rgba(29,155,240,0.42)]"
      />
    </motion.div>
  );
}

/** Transparent-background 3D Gexzy character floating beside Ask Gexzy (no photo frame) */
function GexzyDollAvatar({
  size = 64,
  speaking = false,
}: {
  size?: number;
  speaking?: boolean;
}) {
  const [srcUrl, setSrcUrl] = useState<string | null>(cachedTransparentPerchUrl);

  useEffect(() => {
    let active = true;
    loadTransparentPerch().then((url) => {
      if (active) setSrcUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <motion.div
      style={{ width: size, height: size }}
      animate={
        speaking
          ? { y: [0, -3, 0], scale: [1, 1.04, 1], rotate: [0, 1.5, -1.5, 0] }
          : { y: [0, -2.5, 0], rotate: [0, 1, -1, 0] }
      }
      transition={{
        duration: speaking ? 1.1 : 3.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="relative shrink-0"
    >
      {srcUrl && (
        <img
          src={srcUrl}
          alt="Gexzy"
          className="h-full w-full object-contain drop-shadow-[0_8px_18px_rgba(29,155,240,0.45)]"
        />
      )}
    </motion.div>
  );
}

export default function GexzyWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [isThinking, setIsThinking] = useState(false);
  const [streamingMsg, setStreamingMsg] = useState<{
    id: string;
    fullText: string;
    shownText: string;
    links?: ChatLink[];
  } | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const thinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number>(0);

  const hiddenOnRoute =
    pathname.startsWith("/classic") ||
    pathname.startsWith("/state") ||
    pathname.startsWith("/orderflow") ||
    pathname.startsWith("/radar") ||
    pathname.startsWith("/terminal") ||
    pathname.startsWith("/admin");

  useEffect(() => {
    loadTransparentPerch();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isThinking, streamingMsg?.shownText, open]);

  useEffect(() => {
    return () => {
      if (thinkTimerRef.current) clearTimeout(thinkTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (hiddenOnRoute) return null;

  const isBusy = isThinking || streamingMsg !== null;

  const askQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;

    const reply = getGexzyReply(trimmed);
    const replyId = `g-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed },
    ]);
    setInput("");
    setIsThinking(true);

    thinkTimerRef.current = setTimeout(() => {
      setIsThinking(false);
      const startTime = performance.now();
      const charMs = 14;
      setStreamingMsg({
        id: replyId,
        fullText: reply.text,
        shownText: "",
        links: reply.links,
      });

      const step = (now: number) => {
        const count = Math.min(
          reply.text.length,
          Math.floor((now - startTime) / charMs) + 1
        );
        if (count >= reply.text.length) {
          setStreamingMsg(null);
          setMessages((prev) => [
            ...prev,
            {
              id: replyId,
              sender: "gexzy",
              text: reply.text,
              links: reply.links,
            },
          ]);
          return;
        }
        setStreamingMsg({
          id: replyId,
          fullText: reply.text,
          shownText: reply.text.slice(0, count),
          links: reply.links,
        });
        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    }, 260);
  };

  const resetChat = () => {
    if (thinkTimerRef.current) clearTimeout(thinkTimerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsThinking(false);
    setStreamingMsg(null);
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Gexzy Assistant"
            initial={{ opacity: 0, y: 36, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.9 }}
            transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-28 flex h-[435px] w-[350px] max-w-[calc(100vw-2.5rem)] flex-col rounded-2xl border border-sky-400/35 bg-[#070b14]/95 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            {/* Transparent 3D Gexzy emerging like a genie & resting her real hands on the chatbox edge */}
            <GexzyGeniePerch speaking={isBusy} />

            {/* Header */}
            <div className="flex items-center justify-between rounded-t-2xl border-b border-white/[0.08] bg-[#0a101d] py-2.5 pl-36 pr-3.5">
              <div>
                <div className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                  <span>Gexzy</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {isBusy ? "TYPING" : "ONLINE"}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  GEXZORA Product Helper
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Reset chat"
                  aria-label="Reset chat"
                  onClick={resetChat}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Close Gexzy"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs"
            >
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex flex-col ${
                    m.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.sender === "user"
                        ? "bg-[#1d9bf0] text-white"
                        : "border border-white/[0.08] bg-white/[0.04] text-slate-200"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.links && m.links.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.links.map((l) =>
                        l.external ? (
                          <a
                            key={l.label}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-sky-300 hover:bg-sky-500/20"
                          >
                            {l.label} ↗
                          </a>
                        ) : (
                          <Link
                            key={l.label}
                            href={l.href}
                            onClick={() => setOpen(false)}
                            className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-sky-300 hover:bg-sky-500/20"
                          >
                            {l.label} →
                          </Link>
                        )
                      )}
                    </div>
                  )}
                </motion.div>
              ))}

              {isThinking && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-sky-400"
                        animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                        transition={{
                          duration: 0.7,
                          repeat: Infinity,
                          delay: dot * 0.14,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {streamingMsg && (
                <div className="flex flex-col items-start">
                  <div className="max-w-[88%] rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 leading-relaxed text-slate-200">
                    {streamingMsg.shownText}
                    <span
                      aria-hidden="true"
                      className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.1em] animate-pulse bg-sky-400"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Quick Question Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.06] bg-black/30 px-3 py-2 no-scrollbar">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isBusy}
                  onClick={() => askQuestion(q)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-300 transition hover:border-sky-400/40 hover:text-white disabled:opacity-45"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(input);
              }}
              className="flex items-center gap-2 rounded-b-2xl border-t border-white/[0.08] bg-[#050810] p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Gexzy a question..."
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isBusy || !input.trim()}
                aria-label="Send question"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1d9bf0] text-white transition hover:brightness-110 disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Gexzy Mascot Trigger (hidden while Gexzy is perched on top of the open chatbox) */}
      {!open && (
        <motion.button
          type="button"
          aria-label="Ask Gexzy"
          onClick={() => setOpen(true)}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.96 }}
          className="group flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#080d18]/90 py-1 pl-2 pr-4 shadow-[0_14px_40px_rgba(29,155,240,0.32)] backdrop-blur-xl transition hover:border-sky-300"
        >
          <GexzyDollAvatar size={64} speaking={isBusy} />
          <div className="text-left">
            <div className="flex items-center gap-1 font-display text-xs font-bold text-white">
              <span>Ask Gexzy</span>
              <Sparkles className="h-3 w-3 text-sky-400" />
            </div>
            <div className="font-mono text-[10px] text-sky-300">
              Quick Help
            </div>
          </div>
        </motion.button>
      )}
    </div>
  );
}
