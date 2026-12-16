import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-3xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-slate-400">The link may be old or mistyped.</p>
      <div className="flex gap-3 text-sm">
        <Link href="/" className="rounded-lg bg-[#1d9bf0] px-4 py-2 font-bold text-white">Go home</Link>
        <Link href="/monitor" className="rounded-lg border border-white/15 px-4 py-2 text-slate-300">Open Glimpz</Link>
      </div>
    </main>
  );
}
