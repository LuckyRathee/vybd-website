"use client";

import { BagLines, BagSummary, EmptyBag } from "@/components/bag-lines";
import { useBag } from "@/components/bag-provider";
import { ButtonLink } from "@/components/ui";

export function BagPageContent() {
  const { lines, subtotal } = useBag();
  if (lines.length === 0) {
    return (
      <div className="mt-8 max-w-md">
        <EmptyBag />
      </div>
    );
  }
  return (
    <div className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr]">
      <BagLines />
      <aside className="h-fit space-y-5 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard md:sticky md:top-28">
        <BagSummary />
        <ButtonLink
          href="/checkout"
          aria-disabled={subtotal === null}
          className="w-full aria-disabled:pointer-events-none aria-disabled:opacity-60"
        >
          Checkout →
        </ButtonLink>
      </aside>
    </div>
  );
}
