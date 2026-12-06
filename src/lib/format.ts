import type { GarmentType, PrintMethod } from "@/lib/types";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Prices are stored in paise. */
export function formatPrice(paise: number | null): string {
  return paise === null ? "Price soon" : inr.format(paise / 100);
}

export const garmentTypeLabel: Record<GarmentType, string> = {
  zipper: "Zipper",
  pullover: "Pullover",
};

export const printMethodLabel: Record<PrintMethod, string> = {
  dtf: "DTF print",
  embroidery: "Embroidery",
  mixed: "DTF + embroidery",
};

/**
 * Font size for a design name set in the heavy headline face: as large as
 * `maxPx`, but never so large that its longest word overflows its container
 * (the container needs the Tailwind `@container` class).
 */
export function fitTitle(name: string, maxPx: number): string {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 1);
  // Archivo Black capitals average about 0.76em wide; keep a little slack.
  return `min(${maxPx / 16}rem, ${(94 / (longest * 0.76)).toFixed(1)}cqw)`;
}
