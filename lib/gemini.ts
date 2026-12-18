// Shared Gemini helper (server only). The API key never leaves the server.
// Used by /api/ai and the support-ticket routes.

export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// ---- Rate limits (in memory; reset when the server restarts) -------------
const PER_IP_PER_10_MIN = Number(process.env.AI_LIMIT_PER_10MIN || 15);
const PER_IP_PER_DAY = Number(process.env.AI_LIMIT_PER_DAY || 60);
const GLOBAL_PER_DAY = Number(process.env.AI_LIMIT_GLOBAL_DAY || 1000);

const ipHits = new Map<string, number[]>();
let globalDay = { key: "", count: 0 };

function dayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function checkLimits(ip: string): string | null {
  const now = Date.now();
  const dk = dayKey();
  if (globalDay.key !== dk) globalDay = { key: dk, count: 0 };
  if (globalDay.count >= GLOBAL_PER_DAY) {
    return "AI is busy for today. Please try again tomorrow.";
  }
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < 24 * 3600_000);
  const last10 = hits.filter((t) => now - t < 600_000).length;
  if (last10 >= PER_IP_PER_10_MIN) {
    return "You're asking quickly. Please wait a few minutes and try again.";
  }
  if (hits.length >= PER_IP_PER_DAY) {
    return "Daily AI limit reached for your connection. Try again tomorrow.";
  }
  hits.push(now);
  ipHits.set(ip, hits);
  globalDay.count += 1;
  // keep the map from growing forever
  if (ipHits.size > 5000) {
    for (const [k, v] of ipHits) {
      if (!v.some((t) => now - t < 24 * 3600_000)) ipHits.delete(k);
    }
  }
  return null;
}


// ---- Helpers -------------------------------------------------------------
export type Msg = { role: "user" | "model"; text: string };

export function cleanText(s: unknown, max: number): string {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f]/g, " ").slice(0, max) : "";
}

export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}


export function stripMarkdown(t: string): string {
  return t
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/^\s*[*\-•]\s+/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// If one model is overloaded (503) or slow, try the next one.
const MODEL_CHAIN = Array.from(
  new Set([MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"])
);

async function callOneModel(
  model: string,
  key: string,
  system: string,
  contents: { role: string; parts: { text: string }[] }[],
  maxOutputTokens: number,
  json: boolean
): Promise<
  | { ok: true; text: string }
  | { ok: false; retry: boolean; status?: number; detail?: string }
> {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.4,
    maxOutputTokens,
  };
  if (model.includes("2.5")) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  if (json) generationConfig.responseMimeType = "application/json";

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig,
        }),
        signal: AbortSignal.timeout(10_000),
      }
    );
  } catch (e) {
    console.error(`[ai] ${model} request failed:`, String(e));
    return { ok: false, retry: true, detail: String(e) };
  }

  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 400);
    console.error(`[ai] Gemini ${res.status} (${model}): ${detail}`);
    // overloaded / server errors / unknown model: worth trying another model
    const retry = res.status >= 500 || res.status === 404 || res.status === 429;
    return { ok: false, retry, status: res.status, detail };
  }

  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .map((p: { text?: string }) => p.text || "")
    .join("")
    .trim();
  if (!text) return { ok: false, retry: true, detail: "empty reply" };
  return { ok: true, text: json ? text : stripMarkdown(text) };
}

export async function callGemini(
  system: string,
  contents: { role: string; parts: { text: string }[] }[],
  maxOutputTokens = 800,
  json = false
) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { error: "not_configured" as const };

  let last: { status?: number; detail?: string } = {};
  let sawQuota = false;
  for (const model of MODEL_CHAIN) {
    const r = await callOneModel(model, key, system, contents, maxOutputTokens, json);
    if (r.ok) return { text: r.text };
    if (r.status === 429) sawQuota = true;
    last = r;
    if (!r.retry) break;
  }
  if (sawQuota) return { error: "quota" as const };
  return { error: "upstream" as const, status: last.status ?? 0, detail: last.detail ?? "" };
}

