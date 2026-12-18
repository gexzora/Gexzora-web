"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import FancySelect from "./FancySelect";

type Msg = { id: string; from: "CUSTOMER" | "SUPPORT"; text: string; at: string };
type Ticket = {
  id: string; email: string; name: string; type: string; subject: string; status: string;
  priority: string; priorityBy: string; aiSummary?: string; page?: string;
  messages: Msg[]; createdAt: string; updatedAt: string;
};

const STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"];
const pretty = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace("_", " ");
const STATUS_OPTS = STATUSES.map((v) => ({ value: v, label: pretty(v) }));
const FILTER_OPTS = [{ value: "ACTIVE", label: "Active" }, { value: "ALL", label: "All" }, ...STATUS_OPTS];
const PRIORITIES = ["URGENT", "HIGH", "MEDIUM", "LOW"];
const PCOLOR: Record<string, string> = {
  URGENT: "text-red-300 border-red-400/40", HIGH: "text-orange-300 border-orange-400/40",
  MEDIUM: "text-yellow-200 border-yellow-300/30", LOW: "text-slate-300 border-white/10",
};
const input = "rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/50";
const btn = "rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400 disabled:opacity-50";

export default function AdminSupport() {
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState("ACTIVE");
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const h = (s = secret) => ({ "Content-Type": "application/json", "x-admin-secret": s });

  async function load(s = secret) {
    setMsg("");
    const r = await fetch("/api/admin/tickets", { headers: h(s), cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setAuthed(false); setMsg(j.error || "Failed"); return; }
    setTickets(j.tickets); setAuthed(true);
  }

  async function patch(id: string, p: { status?: string; priority?: string }) {
    const r = await fetch("/api/admin/tickets", { method: "PATCH", headers: h(), body: JSON.stringify({ id, ...p }) });
    if (r.ok) await load();
  }

  async function draft(id: string) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/tickets/draft", { method: "POST", headers: h(), body: JSON.stringify({ id }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setText(j.draft); else setMsg(j.error || "Draft failed");
    setBusy(false);
  }

  async function send(id: string) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/tickets", { method: "POST", headers: h(), body: JSON.stringify({ id, text }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setText(""); await load(); } else setMsg(j.error || "Send failed");
    setBusy(false);
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-sm space-y-3 p-6">
        <h1 className="text-xl font-bold text-white">Support inbox</h1>
        <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Admin secret"
          onKeyDown={(e) => e.key === "Enter" && load()} className={`${input} w-full`} />
        <button onClick={() => load()} className={btn}>Open</button>
        {msg && <p className="text-xs text-red-300">{msg}</p>}
      </div>
    );
  }

  const shown = tickets.filter((t) => filter === "ALL" ? true : filter === "ACTIVE" ? t.status !== "CLOSED" && t.status !== "RESOLVED" : t.status === filter);
  const urgent = tickets.filter((t) => (t.priority === "URGENT" || t.priority === "HIGH") && t.status !== "CLOSED" && t.status !== "RESOLVED").length;
  const cur = tickets.find((t) => t.id === sel) || null;

  return (
    <div className="mx-auto max-w-6xl p-4 text-slate-200">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-white">Support inbox <span className="ml-2 text-sm font-normal text-red-300">{urgent} urgent/high open</span></h1>
        <div className="flex gap-2">
          <FancySelect value={filter} onChange={setFilter} options={FILTER_OPTS} ariaLabel="Filter" className="w-40" menuClassName="right-0 left-auto" />
          <button onClick={() => load()} className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/5">Refresh</button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {shown.length === 0 && <p className="text-sm text-slate-500">No tickets.</p>}
          {[...shown].sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)).map((t, i) => (
            <motion.button key={t.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: Math.min(i, 8) * 0.04 }} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}
              onClick={() => { setSel(t.id); setText(""); setMsg(""); }}
              className={`w-full rounded-lg border bg-white/[0.03] p-3 text-left ${sel === t.id ? "border-cyan-400/50" : "border-white/10"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-white">{t.subject}</span>
                <span className={`shrink-0 rounded-full border px-2 text-[10px] ${PCOLOR[t.priority]}`}>{t.priority}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{t.id} · {t.type} · {t.status} · {t.email}</div>
            </motion.button>
          ))}
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <AnimatePresence mode="wait" initial={false}>
          {!cur ? <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-slate-500">Select a ticket.</motion.p> : (
            <motion.div key={cur.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }} className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">{cur.subject}</h2>
                <p className="text-xs text-slate-500">{cur.id} · {cur.name} &lt;{cur.email}&gt; · {new Date(cur.createdAt).toLocaleString()}{cur.page ? ` · from ${cur.page}` : ""}</p>
                {cur.aiSummary && <p className="mt-2 rounded-md bg-cyan-400/5 px-2 py-1 text-xs text-cyan-200">AI summary: {cur.aiSummary}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <FancySelect value={cur.status} onChange={(v) => patch(cur.id, { status: v })} options={STATUS_OPTS} ariaLabel="Status" className="w-40" />
                <FancySelect value={cur.priority} onChange={(v) => patch(cur.id, { priority: v })} options={PRIORITIES.map((v) => ({ value: v, label: pretty(v) }))} ariaLabel="Priority" className="w-36" />
                <span className="self-center text-[11px] text-slate-500">priority set by {cur.priorityBy}</span>
              </div>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {cur.messages.map((m, i) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05 }}
                    className={`rounded-lg px-3 py-2 text-sm ${m.from === "SUPPORT" ? "bg-cyan-400/10" : "bg-white/[0.06]"}`}>
                    <div className="mb-0.5 text-[10px] uppercase text-slate-500">{m.from} · {new Date(m.at).toLocaleString()}</div>
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </motion.div>
                ))}
              </div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Write a reply, or let AI draft one" className={`${input} w-full`} />
              <div className="flex gap-2">
                <button onClick={() => draft(cur.id)} disabled={busy} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/5 disabled:opacity-50">AI draft</button>
                <button onClick={() => send(cur.id)} disabled={busy || text.trim().length < 2} className={btn}>Send reply</button>
              </div>
              <p className="text-[11px] text-slate-500">AI drafts are suggestions. Read and edit before sending; never promise refunds or dates unless you mean it.</p>
              {msg && <p className="text-xs text-red-300">{msg}</p>}
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
