"use client";

import React, { useEffect, useState } from "react";

const TYPE_MS = 45;
const DELETE_MS = 22;
const HOLD_MS = 2000;

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.1em] animate-pulse rounded-full bg-[#1d9bf0]"
    />
  );
}

/** Types the first line once, then types and erases each phrase on the second line. */
export default function HeroTypewriter({
  title,
  phrases,
}: {
  title: string;
  phrases: string[];
}) {
  const [first, setFirst] = useState(0);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStill(true);
  }, []);

  const phrase = phrases[index];
  const titleDone = first >= title.length;

  useEffect(() => {
    if (still) return;
    let delay = deleting ? DELETE_MS : TYPE_MS;
    let step: () => void;

    if (!titleDone) {
      step = () => setFirst((n) => n + 1);
    } else if (!deleting && count < phrase.length) {
      step = () => setCount((n) => n + 1);
    } else if (!deleting) {
      delay = HOLD_MS;
      step = () => setDeleting(true);
    } else if (count > 0) {
      step = () => setCount((n) => n - 1);
    } else {
      delay = 250;
      step = () => {
        setDeleting(false);
        setIndex((i) => (i + 1) % phrases.length);
      };
    }

    const timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [still, titleDone, first, count, deleting, phrase, phrases.length]);

  return (
    <>
      <span className="sr-only">{`${title} ${phrases[0]}`}</span>
      <span aria-hidden className="block">
        {still ? title : title.slice(0, first)}
        {!still && !titleDone && <Caret />}
        {/* Invisible remainder keeps the layout from jumping while typing. */}
        {!still && <span className="invisible">{title.slice(first)}</span>}
      </span>
      <span aria-hidden className="block min-h-[1.16em] lg:whitespace-nowrap">
        <span className="text-chrome-blue">{still ? phrases[0] : phrase.slice(0, count)}</span>
        {!still && titleDone && <Caret />}
      </span>
    </>
  );
}
