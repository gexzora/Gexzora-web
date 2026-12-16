import React from "react";
import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/risk", label: "Risk Disclosure" },
  { href: "/support", label: "Support" },
];

export default function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex w-full flex-wrap justify-center gap-5 pt-4 text-xs text-slate-400">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="hover:text-white">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
