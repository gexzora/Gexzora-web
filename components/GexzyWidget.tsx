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

function hasWord(text: string, words: string[]): boolean {
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`\\b(${escaped.join("|")})\\b`, "i").test(text);
}

function scoreWords(text: string, words: string[], weight = 2): number {
  let score = 0;
  for (const w of words) {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(text)) {
      score += weight;
    }
  }
  return score;
}

function getGexzyReply(rawInput: string): {
  text: string;
  links?: ChatLink[];
} {
  const q = rawInput.trim().toLowerCase().replace(/[^\w\s-]/g, " ").replace(/\s+/g, " ").trim();

  // 1. Pure greetings / casual conversation (exact or short greeting phrases)
  const greetingWords = [
    "hi",
    "hii",
    "hiii",
    "hello",
    "helo",
    "hey",
    "heyy",
    "yo",
    "sup",
    "vanakkam",
    "namaste",
    "morning",
    "afternoon",
    "evening",
  ];
  const isGreeting =
    hasWord(q, greetingWords) &&
    q.split(" ").length <= 4 &&
    !hasWord(q, ["price", "pricing", "indicator", "atas", "nt8", "ninja", "demo", "gexzora"]);

  if (isGreeting || q === "how are you" || q === "how r u") {
    return {
      text: "Hey there! I'm Gexzy, your GEXZORA guide. How can I help you today? Feel free to ask about our Web Platform, ATAS / NinjaTrader 8 / TradingView indicators, pricing, or setup!",
      links: [
        { label: "Try Free Demo", href: "/classic" },
        { label: "View Pricing", href: "/#pricing" },
      ],
    };
  }

  if (hasWord(q, ["thanks", "thank", "thx", "ty"]) && q.split(" ").length <= 5) {
    return {
      text: "You're very welcome! Let me know anytime if you need help exploring GEXZORA.",
    };
  }

  if (hasWord(q, ["bye", "goodbye", "cya"]) && q.split(" ").length <= 4) {
    return {
      text: "See you around! Happy trading — I'm right here whenever you need me.",
    };
  }

  if (hasWord(q, ["ok", "okay", "cool", "nice", "great", "awesome", "super"]) && q.split(" ").length <= 3) {
    return {
      text: "Glad to help! Tap any topic below or ask me another question whenever you're ready.",
    };
  }

  if (
    q.includes("who are you") ||
    q.includes("what are you") ||
    q.includes("your name")
  ) {
    return {
      text: "I'm Gexzy, the GEXZORA product assistant! I can walk you through our Web Platform, desktop indicators, pricing, and setup.",
      links: [
        { label: "Explore Platform", href: "/classic" },
        { label: "Browse Indicators", href: "/indicators" },
      ],
    };
  }

  // 2. Weighted intent scoring with strict word boundaries
  const atasScore = scoreWords(q, ["atas", "dll"], 3);
  const nt8Score = scoreWords(q, ["nt8", "ninja", "ninjatrader", "ninjascript"], 3);
  const tvScore = scoreWords(q, ["tv", "tradingview", "pine", "pinescript"], 3);

  if (atasScore > 0 && nt8Score > 0) {
    return {
      text: "Both ATAS and NinjaTrader 8 include Orderflow (Footprint, Big Trades, CVD), Volume & Market Profile (TPO), and MBO & Liquidity Heatmap. ATAS uses native .dll modules, while NT8 uses compiled NinjaScript .zip add-ons.",
      links: [
        { label: "ATAS Indicators", href: "/indicators/atas" },
        { label: "NinjaTrader 8", href: "/indicators/ninjatrader-8" },
        { label: "Compare Pricing", href: "/#pricing" },
      ],
    };
  }

  const intents: {
    score: number;
    text: string;
    links?: ChatLink[];
  }[] = [
    {
      score: scoreWords(q, [
        "price", "pricing", "cost", "plan", "plans", "free", "demo",
        "trial", "monthly", "yearly", "annual", "cancel", "subscription", "affordable", "cheap",
      ]),
      text: "You can try the Web Platform free in Demo mode with no sign-in required! Current web plan prices are in the Pricing section, and each indicator shows its price on its product page.",
      links: [
        { label: "Compare Plans", href: "/#pricing" },
        { label: "Try Free Demo", href: "/classic" },
      ],
    },
    {
      score: scoreWords(q, ["z-gamma", "zgamma", "ceiling", "floor", "call wall", "put wall", "zero gamma", "flip", "classic"]),
      text: "Z-Gamma (/classic) is our main options gamma chart: it plots today's Call Wall (Ceiling), Put Wall (Floor), and Zero Gamma Flip Line directly alongside candlesticks, with 1-second updates, ES/NQ conversion, and Session Replay.",
      links: [
        { label: "Open Z-Gamma", href: "/classic" },
      ],
    },
    {
      score: scoreWords(q, ["d-pulse", "dpulse", "vanna", "charm", "delta", "dex", "greeks", "state"]),
      text: "D-Pulse (/state) breaks down dealer positioning across Gamma, Delta (DEX), Vanna, and Charm at every strike price so you can quickly see bullish vs. bearish pressure.",
      links: [
        { label: "Open D-Pulse", href: "/state" },
      ],
    },
    {
      score: scoreWords(q, ["velocity-x", "velocityx", "velocity", "orderflow", "hedging", "speed", "agg dex"]),
      text: "Velocity-X (/orderflow) tracks intraday option hedging speed, aggressive buying vs. selling pressure, Vanna, and Charm flows over the session.",
      links: [
        { label: "Open Velocity-X", href: "/orderflow" },
      ],
    },
    {
      score: scoreWords(q, ["glimpz", "monitor", "regime", "playbook"]),
      text: "Gexzora Glimpz (/monitor) gives you a 10-second plain-English read of the market: Calm vs. Fast regime, conviction score, key walls ladder, and an actionable session playbook.",
      links: [
        { label: "Open Gexzora Glimpz", href: "/monitor" },
      ],
    },
    {
      score:
        scoreWords(q, ["gexzora profile", "volume profile", "market profile", "tpo", "naked poc", "range profile", "session replay"]) +
        (q.includes("profile") && (nt8Score > 0 || q.includes("gexzora")) ? 2 : 0),
      text: "GEXZORA Profile (NT8) combines Volume Profile, Delta Profile, Market Profile (TPO), VWAP, Naked POC tracking, Range Profile (Alt+Drag), and built-in bar-by-bar Session Replay in one NinjaTrader 8 indicator.",
      links: [
        { label: "View GEXZORA Profile", href: "/indicators/ninjatrader-8/gexzora-profile" },
        { label: "All NT8 Indicators", href: "/indicators/ninjatrader-8" },
      ],
    },
    {
      score:
        atasScore +
        nt8Score +
        tvScore +
        scoreWords(q, ["indicator", "indicators", "footprint", "mbo", "profile", "vp", "mp", "heatmap", "big trades"]),
      text: "Our Indicators Marketplace is organized into ATAS (.dll), NinjaTrader 8 (NinjaScript), and TradingView (Pine v5). Modules are split cleanly into Orderflow (Footprint, Big Trades, CVD), VP & MP (TPO), and MBO & Liquidity. Native GEX Add-Ons & Automated Algos are coming soon!",
      links: [
        { label: "ATAS", href: "/indicators/atas" },
        { label: "NinjaTrader 8", href: "/indicators/ninjatrader-8" },
        { label: "TradingView", href: "/indicators/tradingview" },
      ],
    },
    {
      score: scoreWords(q, ["install", "setup", "mac", "windows", "download", "import"]),
      text: "Setup takes under 5 minutes! The GEXZORA Web Platform runs in any Mac or Windows browser with zero install. For ATAS (.dll) and NinjaTrader 8 (.zip), each product page includes step-by-step import instructions.",
      links: [
        { label: "Documentation", href: "/docs" },
        { label: "Indicators Hub", href: "/indicators" },
      ],
    },
    {
      score: scoreWords(q, ["feed", "opra", "data", "futures", "es", "nq", "basis", "bridge"]),
      text: "No separate OPRA options data feed is required! GEXZORA includes built-in options gamma levels and automatic SPX→ES & NDX→NQ futures basis conversion right out of the box.",
      links: [
        { label: "ES/NQ Basis Bridge", href: "/indicators#bridge" },
        { label: "Open Z-Gamma", href: "/classic" },
      ],
    },
    {
      score: scoreWords(q, ["algo", "algos", "strategy", "strategies", "automation", "automated", "soon"]),
      text: "Automated Strategies / Algos and native GEX indicator add-ons are next on our roadmap! Today you can trade live GEX structure on the Web Platform while using our Orderflow, VP/MP, and MBO indicators on desktop.",
      links: [
        { label: "Strategies Roadmap", href: "/indicators/strategies" },
        { label: "Open Z-Gamma", href: "/classic" },
      ],
    },
    {
      score: scoreWords(q, ["login", "signin", "signup", "register", "account", "password"]),
      text: "You can sign in or create a free account on our Login page to manage your plan, active sessions, and saved alerts — or explore the Demo terminal with no sign-in!",
      links: [
        { label: "Login / Create Account", href: "/login" },
        { label: "Try Free Demo", href: "/classic" },
      ],
    },
    {
      score: scoreWords(q, ["discord", "telegram", "social", "socials", "contact", "support", "youtube", "insta", "instagram", "community"]),
      text: "Our community and support team are active daily on Discord and Telegram — jump in anytime!",
      links: [
        { label: "Discord", href: "https://discord.gg/d6FBYB33e", external: true },
        { label: "Telegram", href: "https://t.me/+eFbiDa9LgmAxMmRl", external: true },
        { label: "YouTube", href: "https://www.youtube.com/@Gexzora", external: true },
      ],
    },
    {
      score: scoreWords(q, ["gexzora", "platform", "terminal", "features", "what", "offer", "about"]),
      text: "GEXZORA gives you two clean tools: (1) our Web Platform — Z-Gamma, D-Pulse, Velocity-X, and Gexzora Glimpz — for live options gamma & flow, plus (2) native indicators for ATAS, NinjaTrader 8, and TradingView.",
      links: [
        { label: "Open Z-Gamma", href: "/classic" },
        { label: "Open Gexzora Glimpz", href: "/monitor" },
        { label: "Indicators", href: "/indicators" },
      ],
    },
  ];

  const best = intents.reduce(
    (acc, cur) => (cur.score > acc.score ? cur : acc),
    { score: 0, text: "" }
  );

  if (best.score > 0) {
    return { text: best.text, links: best.links };
  }

  return {
    text: "I'm not sure about that one yet! I'm best at helping with GEXZORA Web Platform (Z-Gamma, D-Pulse, Velocity-X, Gexzora Glimpz), ATAS / NT8 / TradingView indicators, pricing, and setup — or you can chat with our team on Discord.",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Discord Support", href: "https://discord.gg/d6FBYB33e", external: true },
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

        const isProtectedCore = (x: number, y: number) => {
          // Strict inner ellipses inside the head/hair and torso so corners around the head stay transparent
          const hx = (x - w * 0.5) / (w * 0.15);
          const hy = (y - h * 0.41) / (h * 0.17);
          const tx = (x - w * 0.5) / (w * 0.18);
          const ty = (y - h * 0.76) / (h * 0.12);
          return hx * hx + hy * hy <= 1 || tx * tx + ty * ty <= 1;
        };

        const isBackdrop = (idx: number, x: number, y: number) => {
          if (isProtectedCore(x, y)) return false;
          const p = idx * 4;
          return data[p] < 16 && data[p + 1] < 20 && data[p + 2] < 30;
        };

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          if (isBackdrop(idx, x, y)) {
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

  // Gexzy is the visitor guide: shown on the home page only
  const hiddenOnRoute = pathname !== "/";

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

  const streamReply = (
    replyId: string,
    text: string,
    links?: ChatLink[],
    charMs = 14
  ) => {
    setIsThinking(false);
    const startTime = performance.now();
    setStreamingMsg({ id: replyId, fullText: text, shownText: "", links });

    const step = (now: number) => {
      const count = Math.min(text.length, Math.floor((now - startTime) / charMs) + 1);
      if (count >= text.length) {
        setStreamingMsg(null);
        setMessages((prev) => [
          ...prev,
          { id: replyId, sender: "gexzy", text, links },
        ]);
        return;
      }
      setStreamingMsg({
        id: replyId,
        fullText: text,
        shownText: text.slice(0, count),
        links,
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const askQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;

    // Built-in answer: used for its links, and as the fallback if AI is unavailable.
    const reply = getGexzyReply(trimmed);
    const replyId = `g-${Date.now()}`;

    // Recent conversation for the AI (skip the welcome message)
    const history = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        text: m.text,
      }));

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed },
    ]);
    setInput("");
    setIsThinking(true);

    (async () => {
      try {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "gexzy",
            messages: [...history, { role: "user", text: trimmed }],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data.text === "string" && data.text) {
          streamReply(replyId, data.text, reply.links, 4);
          return;
        }
        if (res.status === 429 && data.message) {
          streamReply(replyId, data.message, reply.links);
          return;
        }
        console.warn("[gexzy-ai] using built-in answer:", res.status, data);
      } catch (err) {
        console.warn("[gexzy-ai] request failed, using built-in answer:", err);
      }
      streamReply(replyId, reply.text, reply.links);
    })();
  };

  const resetChat = () => {
    if (thinkTimerRef.current) clearTimeout(thinkTimerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsThinking(false);
    setStreamingMsg(null);
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div
      className={`fixed bottom-20 right-3 z-50 flex origin-bottom-right flex-col items-end gap-3 lg:bottom-5 lg:right-5 ${
        open ? "" : "max-md:scale-[0.7]"
      }`}
    >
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
