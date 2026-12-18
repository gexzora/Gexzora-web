import React from "react";
import SiteNavbar from "./SiteNavbar";
import LegalLinks from "./LegalLinks";

export default function LegalPage({
  title,
  sections,
  draft = true,
  children,
}: {
  title: string;
  sections: { heading: string; body: string }[];
  draft?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#040508]">
      <SiteNavbar />
      <main className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="font-display text-3xl font-bold text-white">{title}</h1>
        {draft && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            Draft while the site is in development. This text will be reviewed before launch.
          </p>
        )}
        {sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-base font-bold text-white">{s.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.body}</p>
          </section>
        ))}
        {children}
      </main>
      <footer className="border-t border-white/[0.07] pb-8">
        <LegalLinks />
      </footer>
    </div>
  );
}
