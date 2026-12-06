"use client";

import { useEffect, useState } from "react";

/** Length of the intro in globals.css, plus a little slack. */
const LENGTH = 2800;

function finish() {
  // "done" keeps the hero's delayed entrance timings; "seen" would reset them mid-play.
  document.documentElement.dataset.intro = "done";
}

/** Skip button, and lifts the scroll lock once the intro has played. */
export function IntroControl() {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (document.documentElement.dataset.intro !== "play") return;
    const show = window.setTimeout(() => setPlaying(true), 0);
    const end = window.setTimeout(() => {
      finish();
      setPlaying(false);
    }, LENGTH);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        finish();
        setPlaying(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(end);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!playing) return null;
  return (
    <button
      type="button"
      onClick={() => {
        finish();
        setPlaying(false);
      }}
      className="ig-skip fixed right-4 bottom-4 z-[91] min-h-11 rounded-full border border-white/25 bg-white/10 px-5 font-mono text-xs tracking-widest text-white uppercase backdrop-blur-sm hover:bg-white/20"
    >
      Skip intro
    </button>
  );
}
