"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import FancySelect from "./FancySelect";

type Msg = { id: string; from: "CUSTOMER" | "SUPPORT"; text: string; at: string };
type Ticket = {
  id: string; type: string; subject: string; description: string; status: string;
  priority: string; messages: Msg[]; createdAt: string; updatedAt: string;
};

const TYPES = [
  { v: "QUESTION", l: "Question" },
  { v: "BUG", l: "Something is broken" },
  { v: "INCIDENT", l: "Incident (can't use it)" },
  { v: "BILLING", l: "Billing" },
];

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Open", IN_PROGRESS: "In progress", WAITING: "Replied", RESOLVED: "Resolved", CLOSED: "Closed",
};

const input =
  "w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/50";
const btn =
  "rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-cyan-400 disabled:opacity-50";

function fmt(d: string) {
  try { return new Date(d).toLocaleString(); } catch { return d; }
}

export default function SupportCenter() {
  const [state, setState] = useState<"loading" | "anon" | "ready">("loading");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  const [type, setType] = useState("QUESTION");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [reply, setReply] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/tickets", { cache: "no-store" });
      if (r.status === 401) { setState("anon"); return; }
      const j = await r.json();
      setTickets(j.tickets || []);
      setState("ready");
    } catch {
      setState("ready");
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function getHint() {
    setHint(null); setErr(""); setHintBusy(true);
    try {
      const r = await fetch("/api/tickets/suggest", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, description }),
      });
      const j = await r.json();
      if (r.ok) setHint(j.answer || "No instant answer for this one. Go ahead and submit the ticket.");
      else setErr(j.message || (j.error === "not_configured" ? "Instant answers are not switched on." : "Could not check right now."));
    } catch { setErr("Could not check right now."); }
    setHintBusy(false);
  }

  async function submit() {
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, description, page: typeof window !== "undefined" ? document.referrer : "" }),
      });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || "Could not submit."); }
      else {
        setSubject(""); setDescription(""); setHint(null);
        await load(); setOpenId(j.ticket.id);
      }
    } catch { setErr("Could not submit."); }
    setBusy(false);
  }

  async function sendReply(id: string) {
    setErr(""); setBusy(true);
    try {
      const r = await fetch(`/api/tickets/${id}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: reply }),
      });
      const j = await r.json();
      if (!r.ok) setErr(j.error || "Could not send.");
      else { setReply(""); await load(); }
    } catch { setErr("Could not send."); }
    setBusy(false);
  }

  if (state === "loading") return <p className="mt-8 text-sm text-slate-400">Loading…</p>;
  if (state === "anon") {
    return (
      <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-sm text-slate-300">
        Please <Link href="/login" className="font-semibold text-cyan-300 underline">sign in</Link> to raise or track a ticket.
      </div>
    );
  }

  const canSubmit = subject.trim().length >= 3 && description.trim().length >= 10 && !busy;

  return (
    <div className="mt-8 space-y-8">
      <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-base font-bold text-white">Raise a ticket</h2>
        <div className="mt-4 space-y-3">
          <FancySelect value={type} onChange={setType} options={TYPES.map((t) => ({ value: t.v, label: t.l }))} ariaLabel="Ticket type" className="w-full" />
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} placeholder="Short subject" className={input} />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={5}
            placeholder="What happened? Include the page, symbol and time. Never include your password." className={input} />
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={submit} disabled={!canSubmit} className={btn}>{busy ? "Sending…" : "Submit ticket"}</button>
            <button onClick={getHint} disabled={hintBusy || description.trim().length < 15}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/5 disabled:opacity-50">
              {hintBusy ? "Checking…" : "Get instant help first"}
            </button>
          </div>
          {err && <p className="text-xs text-red-300">{err}</p>}
          <AnimatePresence>
            {hint && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-3 text-sm leading-relaxed text-slate-200">
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">AI suggestion</div>
                {hint}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold text-white">Your tickets</h2>
        {tickets.length === 0 && <p className="mt-3 text-sm text-slate-400">No tickets yet.</p>}
        <div className="mt-3 space-y-2">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-xl border border-white/10 bg-white/[0.03]">
              <button onClick={() => { setOpenId(openId === t.id ? null : t.id); setErr(""); setReply(""); }}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">{t.subject}</span>
                  <span className="text-[11px] text-slate-500">{t.id} · {fmt(t.updatedAt)}</span>
                </span>
                <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-slate-300">
                  {STATUS_LABEL[t.status] || t.status}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {openId === t.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden">
                    <div className="space-y-2 border-t border-white/10 px-4 py-3">
                      {t.messages.map((m) => (
                        <div key={m.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.from === "SUPPORT" ? "bg-cyan-400/10 text-slate-100" : "ml-auto bg-white/[0.06] text-slate-200"}`}>
                          <div className="mb-0.5 text-[10px] uppercase tracking-wider text-slate-500">
                            {m.from === "SUPPORT" ? "Support" : "You"} · {fmt(m.at)}
                          </div>
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                      ))}
                      {t.status !== "CLOSED" ? (
                        <div className="flex gap-2 pt-1">
                          <input value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} placeholder="Write a reply" className={input} />
                          <button onClick={() => sendReply(t.id)} disabled={busy || reply.trim().length < 2} className={btn}>Send</button>
                        </div>
                      ) : <p className="text-xs text-slate-500">This ticket is closed.</p>}
                      {err && <p className="text-xs text-red-300">{err}</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
