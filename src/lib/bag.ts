import { SIZES, type Design, type Size, type VersionKey } from "@/lib/types";

/**
 * The bag stores identity only (design, version, size, quantity). Names and
 * prices are always read from the catalogue when the bag is shown, so a
 * stored price can never be trusted or go stale.
 */
export type BagLine = {
  slug: string;
  version: VersionKey;
  size: Size;
  qty: number;
};

export type PricedLine = BagLine & {
  design: Design;
  /** Unit price in paise; null while the design has no price. */
  unitPrice: number | null;
};

export const MAX_QTY_PER_LINE = 5;
export const STORAGE_KEY = "vybd.bag.v1";

export function lineKey(l: Pick<BagLine, "slug" | "version" | "size">) {
  return `${l.slug}:${l.version}:${l.size}`;
}

export function clampQty(n: number) {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.round(n)));
}

/** Parse stored JSON defensively: unknown shapes, designs or sizes are dropped. */
export function parseBag(raw: string | null, designs: Design[]): BagLine[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const known = new Set(designs.map((d) => d.slug));
  const merged = new Map<string, BagLine>();
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const { slug, version, size, qty } = item as Record<string, unknown>;
    if (typeof slug !== "string" || !known.has(slug)) continue;
    if (version !== "a" && version !== "b") continue;
    if (typeof size !== "string" || !(SIZES as readonly string[]).includes(size)) continue;
    const line: BagLine = { slug, version, size: size as Size, qty: clampQty(Number(qty)) };
    const key = lineKey(line);
    const prev = merged.get(key);
    merged.set(key, prev ? { ...prev, qty: clampQty(prev.qty + line.qty) } : line);
  }
  return [...merged.values()];
}

export function priceLines(lines: BagLine[], designs: Design[]): PricedLine[] {
  const bySlug = new Map(designs.map((d) => [d.slug, d]));
  return lines.flatMap((l) => {
    const design = bySlug.get(l.slug);
    return design ? [{ ...l, design, unitPrice: design.price }] : [];
  });
}

export function bagTotals(lines: PricedLine[]) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const allPriced = lines.every((l) => l.unitPrice !== null);
  const subtotal = allPriced ? lines.reduce((n, l) => n + (l.unitPrice as number) * l.qty, 0) : null;
  return { count, subtotal };
}
