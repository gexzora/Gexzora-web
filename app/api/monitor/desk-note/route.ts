import { NextResponse } from "next/server";
import {
  deskHeadline,
  diffDeskSnapshots,
  type DeskSnapshot,
} from "@/lib/monitor-logic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOLDOWN_MS = 5 * 60 * 1000;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

type CacheEntry = { at: number; note: string; source: "ai" | "rules" };
const cache = new Map<string, CacheEntry>();

const SYSTEM_PROMPT = `You write the Desk Note for a gamma-exposure session monitor.
You receive the rule engine's current state as JSON, plus what changed since the last look.
Write ONE plain-English sentence (two at most) on what matters right now and what changed.
Rules:
- Describe only. Never direct.
- Never say buy, sell, long, short, enter, entry, exit, target, stop or fade.
- Never invent a price level or any number. Use only numbers that appear in the input.
- If a skip trigger is present, say the GEX thesis is void.
- Output the sentence only, no preamble, no quotes.`;

function isSnapshot(x: unknown): x is DeskSnapshot {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  return (
    typeof s.symbol === "string" &&
    typeof s.regime === "string" &&
    typeof s.conviction === "string" &&
    typeof s.spot === "number" &&
    typeof s.zeroGamma === "number" &&
    typeof s.deltaPts === "number" &&
    typeof s.flow === "string" &&
    typeof s.scenario === "string" &&
    typeof s.liveFeed === "boolean" &&
    Array.isArray(s.skips) &&
    Array.isArray(s.cautions) &&
    typeof s.headline === "string"
  );
}

/** Reject anything that directs, or that carries a number the engine did not produce. */
function passesGuard(note: string, snap: DeskSnapshot): boolean {
  if (!note || note.length > 320) return false;
  if (/\b(buy|sell|long|short|enter|entry|exit|target|stop|fade)s?\b/i.test(note))
    return false;
  const allowed = new Set(JSON.stringify(snap).match(/\d+(?:\.\d+)?/g) ?? []);
  const used = note.match(/\d+(?:\.\d+)?/g) ?? [];
  return used.every((n) => allowed.has(n));
}

async function callModel(
  snap: DeskSnapshot,
  changes: string[]
): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 120,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: JSON.stringify({ state: snap, changed_since_last_look: changes }),
        },
      ],
    }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
  };
  return (data.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join(" ")
    .trim();
}

export async function POST(req: Request) {
  let body: { snapshot?: unknown; previous?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!isSnapshot(body.snapshot))
    return NextResponse.json({ error: "Invalid snapshot" }, { status: 400 });

  const snap = body.snapshot;
  const prev = isSnapshot(body.previous) ? body.previous : null;
  const changes = prev ? diffDeskSnapshots(prev, snap) : [];
  const hasEdge = snap.regime !== "NEUTRAL" && snap.skips.length === 0;

  // No edge and nothing changed: deterministic headline, no model call.
  if (!hasEdge && prev && changes.length === 0) {
    return NextResponse.json({
      note: deskHeadline(snap),
      source: "rules",
      generatedAt: Date.now(),
      cooldownUntil: null,
    });
  }

  const key = snap.symbol;
  const cached = cache.get(key);
  const now = Date.now();
  if (cached && now - cached.at < COOLDOWN_MS) {
    return NextResponse.json({
      note: cached.note,
      source: cached.source,
      generatedAt: cached.at,
      cooldownUntil: cached.at + COOLDOWN_MS,
    });
  }

  let note: string | null = null;
  try {
    note = await callModel(snap, changes);
  } catch {
    note = null;
  }
  const useAi = !!note && passesGuard(note, snap);
  const entry: CacheEntry = {
    at: now,
    note: useAi ? (note as string) : deskHeadline(snap),
    source: useAi ? "ai" : "rules",
  };
  cache.set(key, entry);

  return NextResponse.json({
    note: entry.note,
    source: entry.source,
    generatedAt: entry.at,
    cooldownUntil: entry.at + COOLDOWN_MS,
  });
}
