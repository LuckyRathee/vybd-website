"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { BagLines, BagSummary, EmptyBag } from "@/components/bag-lines";
import { useBag } from "@/components/bag-provider";

/** Header bag button with the live count. Renders 0 on the server and first paint, then the stored count. */
export function BagButton() {
  const { count, setOpen } = useBag();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="group relative flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-white shadow-hard-sm transition-transform hover:-rotate-3 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
      aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
    >
      <BagIcon />
      {count > 0 && (
        // Keyed on the count so the badge pops each time something is added.
        <span
          key={count}
          aria-hidden
          className="intro-pop absolute -top-2.5 -right-2.5 flex h-6 min-w-6 items-center justify-center rounded-full border-[2.5px] border-ink bg-red px-1 font-mono text-[0.6875rem] leading-none font-bold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}

/** Shopping bag with handles, drawn to match the thick-outline style. */
function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[22px] overflow-visible">
      <path
        d="M4.5 8.5h15l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.2a1.5 1.5 0 0 1-1.5-1.3L4.5 8.5Z"
        fill="#c4161c"
        stroke="#0e0e0e"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"
        fill="none"
        stroke="#0e0e0e"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Slide-out bag, built on the native dialog element for focus handling and Escape to close. */
export function BagDrawer() {
  const { lines, open, setOpen, count, subtotal } = useBag();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => setOpen(false);

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
      aria-label="Bag"
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l-[3px] border-ink bg-paper p-0 text-ink backdrop:bg-ink/60 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b-[3px] border-ink px-5 py-4">
        <h2 className="mix font-display text-4xl leading-none uppercase">
          Your <em>bag</em>
        </h2>
        <button
          type="button"
          onClick={close}
          className="flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-white font-bold shadow-hard-sm"
          aria-label="Close bag"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {lines.length === 0 ? <EmptyBag onNavigate={close} /> : <BagLines onNavigate={close} />}
      </div>

      {lines.length > 0 && (
        <div className="space-y-4 border-t-[3px] border-ink bg-white px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
          <BagSummary />
          <Link
            href="/checkout"
            onClick={close}
            aria-disabled={subtotal === null || count === 0}
            className="flex min-h-12 w-full items-center justify-center rounded-[14px] border-[3px] border-ink bg-red font-bold tracking-wide text-white uppercase shadow-hard aria-disabled:pointer-events-none aria-disabled:opacity-60"
          >
            Checkout →
          </Link>
          <Link
            href="/bag"
            onClick={close}
            className="block text-center font-mono text-xs font-bold uppercase underline underline-offset-2"
          >
            View full bag
          </Link>
        </div>
      )}
    </dialog>
  );
}
