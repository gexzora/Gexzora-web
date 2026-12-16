"use client";

import React from "react";

export const GEXZORA_SOCIALS = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/gexzora/",
    hoverClass: "hover:border-pink-500/40 hover:text-pink-300",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    ),
  },
  {
    name: "Discord",
    href: "https://discord.gg/d6FBYB33e",
    hoverClass: "hover:border-indigo-400/40 hover:text-indigo-300",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
        <path d="M19.54 5.33A16.3 16.3 0 0 0 15.46 4a11.3 11.3 0 0 0-.52 1.07 15.1 15.1 0 0 0-5.88 0A11.3 11.3 0 0 0 8.54 4a16.3 16.3 0 0 0-4.08 1.33C1.88 9.2 1.18 12.98 1.53 16.71a16.4 16.4 0 0 0 5 2.54 12.2 12.2 0 0 0 1.07-1.75 10.6 10.6 0 0 1-1.69-.82c.14-.1.28-.21.41-.32a11.7 11.7 0 0 0 10.36 0c.13.11.27.22.41.32-.54.32-1.11.6-1.69.82.31.62.67 1.2 1.07 1.75a16.4 16.4 0 0 0 5-2.54c.41-4.32-.7-8.06-2.93-11.38ZM8.68 14.41c-.97 0-1.77-.9-1.77-2s.78-2 1.77-2c.99 0 1.78.9 1.77 2 0 1.1-.78 2-1.77 2Zm6.64 0c-.97 0-1.77-.9-1.77-2s.78-2 1.77-2c.99 0 1.78.9 1.77 2 0 1.1-.78 2-1.77 2Z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@Gexzora",
    hoverClass: "hover:border-rose-500/40 hover:text-rose-300",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    ),
  },
  {
    name: "Telegram",
    href: "https://t.me/+eFbiDa9LgmAxMmRl",
    hoverClass: "hover:border-sky-400/40 hover:text-sky-300",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
        <path d="M20.66 4.44a1.2 1.2 0 0 0-1.26-.15L3.36 10.97a1.1 1.1 0 0 0 .06 2.06l3.94 1.32 1.52 4.8a1.1 1.1 0 0 0 1.8.48l2.22-2.06 4.1 3.01a1.2 1.2 0 0 0 1.88-.73l2.9-14.08a1.2 1.2 0 0 0-.12-.33Zm-3.68 3.63-6.77 6.08a.6.6 0 0 0-.18.33l-.34 1.97-.97-3.07 8.26-5.31Z" />
      </svg>
    ),
  },
];

export default function SocialLinks() {
  return (
    <div className="flex items-center gap-2" aria-label="GEXZORA Social Links">
      {GEXZORA_SOCIALS.map((s) => (
        <a
          key={s.name}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.name}
          title={s.name}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition ${s.hoverClass}`}
        >
          {s.icon}
        </a>
      ))}
    </div>
  );
}
