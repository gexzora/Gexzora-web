"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import GexzoraBrand from "@/components/GexzoraBrand";

function BillingContent() {
  const params = useSearchParams();
  const router = useRouter();
  const plan = params.get("plan") || "pro";
  const billing = params.get("billing") || "monthly";
  const status = params.get("status") || "dev_checkout";

  const [activating, setActivating] = useState(false);
  const [activated, setActivated] = useState(status === "success");
  const [error, setError] = useState<string | null>(null);

  const handleDevActivate = async () => {
    setActivating(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ devConfirm: true, planId: plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not activate preview tier.");
        return;
      }
      setActivated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#030407] p-4 text-[#dce3ee]">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#070a10] p-7 shadow-2xl"
      >
        <div className="mb-5 flex flex-col items-center border-b border-white/10 pb-4 text-center">
          <Link href="/">
            <GexzoraBrand subtitle="SUBSCRIPTION CHECKOUT" />
          </Link>
        </div>

        {activated ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h1 className="font-display text-xl font-bold text-white">
              Plan Active: {plan.toUpperCase()}
            </h1>
            <p className="text-xs text-slate-400">
              Your account tier has been updated. All terminal entitlements and session limits for {plan.toUpperCase()} are now live.
            </p>
            <button
              onClick={() => router.push("/classic")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d9bf0] to-blue-600 py-2.5 font-mono text-xs font-bold text-white"
            >
              OPEN TERMINAL NOW <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-sky-300">
              <CreditCard className="h-4 w-4" />
              SANDBOX CHECKOUT ({plan.toUpperCase()} • {billing.toUpperCase()})
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Open sandbox checkout is active. Click below to switch your terminal to the{" "}
              <strong className="text-white">{plan.toUpperCase()}</strong> plan immediately (no sign-in required).
            </p>
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {error}{" "}
                <Link href="/login" className="underline text-white">
                  Sign in here
                </Link>
              </div>
            )}
            <button
              disabled={activating}
              onClick={handleDevActivate}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d9bf0] py-2.5 font-mono text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
            >
              {activating ? "ACTIVATING..." : `ACTIVATE ${plan.toUpperCase()} PLAN`}
            </button>
            <div className="flex items-center justify-between pt-2 font-mono text-[11px] text-slate-500">
              <Link href="/" className="hover:text-white">
                â† Back Home
              </Link>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Stripe Ready
              </span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#030407] font-mono text-xs text-slate-400">
          Loading checkout...
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
