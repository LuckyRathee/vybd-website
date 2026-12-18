"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Re-reads the page every few seconds while something is still settling (a payment being
 * confirmed), then stops and offers a button instead of polling forever.
 */
export function AutoRefresh({ everySeconds = 5, forSeconds = 180 }: { everySeconds?: number; forSeconds?: number }) {
  const router = useRouter();
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - started > forSeconds * 1000) {
        window.clearInterval(timer);
        setStopped(true);
        return;
      }
      router.refresh();
    }, everySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [router, everySeconds, forSeconds]);

  if (!stopped) return null;
  return (
    <button
      type="button"
      onClick={() => {
        setStopped(false);
        router.refresh();
      }}
      className="font-mono text-xs font-bold uppercase underline underline-offset-2"
    >
      Check again
    </button>
  );
}
