"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-2xl font-bold text-white">Something went wrong</h1>
      <p className="text-sm text-slate-400">Your settings are safe. Try again.</p>
      <div className="flex gap-3 text-sm">
        <button type="button" onClick={reset} className="rounded-lg bg-[#1d9bf0] px-4 py-2 font-bold text-white">Try again</button>
        <Link href="/" className="rounded-lg border border-white/15 px-4 py-2 text-slate-300">Go home</Link>
      </div>
    </main>
  );
}
