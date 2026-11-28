"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shows what went wrong on an admin page instead of a blank screen. */
export default function AdminError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-2xl border-[3px] border-ink bg-white p-6 shadow-hard">
        <p className="font-mono text-[11px] font-bold text-red uppercase">Something broke</p>
        <h1 className="mt-1 font-display text-4xl uppercase">This page didn&apos;t load.</h1>
        <pre className="mt-4 max-h-48 overflow-auto rounded-lg bg-paper p-3 font-mono text-xs whitespace-pre-wrap">
          {error.message || "Unknown error"}
          {error.digest ? `\n\nRef: ${error.digest}` : ""}
        </pre>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-[12px] border-[3px] border-ink bg-red px-4 py-2 font-bold text-white uppercase shadow-hard-sm"
          >
            Try again
          </button>
          <Link href="/admin" className="rounded-[12px] border-[3px] border-ink bg-white px-4 py-2 font-bold uppercase shadow-hard-sm">
            Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
