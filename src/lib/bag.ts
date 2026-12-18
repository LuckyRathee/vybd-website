import { pairSaving } from "@/lib/pricing";
import { type Design, type Size, type VersionKey } from "@/lib/types";

/**
 * The bag stores identity only (design, version, size, quantity). Names and
 * prices are always read from the catalogue when the bag is shown, so a
 * stored price can never be trusted or go stale.
 */
export type BagLine = {
  slug: string;
  /** Garment colour name. */
  colour: string;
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
/** Different items (design, colour, version, size) one bag and one order can hold. Same limit everywhere. */
export const MAX_BAG_LINES = 40;
export const STORAGE_KEY = "vybd.bag.v1";

export function lineKey(l: Pick<BagLine, "slug" | "colour" | "version" | "size">) {
  return `${l.slug}:${l.colour}:${l.version}:${l.size}`;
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

  const bySlug = new Map(designs.map((d) => [d.slug, d]));
  const merged = new Map<string, BagLine>();
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const { slug, colour, version, size, qty } = item as Record<string, unknown>;
    const design = typeof slug === "string" ? bySlug.get(slug) : undefined;
    if (!design || typeof slug !== "string") continue;
    if (version !== "a" && (version !== "b" || !design.hasVersions)) continue;
    if (typeof size !== "string" || !(design.sizes as readonly string[]).includes(size)) continue;
    // Bags saved before colours existed have none: only safe when the design has a single colour.
    const colourName =
      typeof colour === "string" ? colour : design.colours.length === 1 ? design.colours[0].name : null;
    if (!colourName || !design.colours.some((c) => c.name === colourName)) continue;
    const line: BagLine = { slug, colour: colourName, version, size: size as Size, qty: clampQty(Number(qty)) };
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

/**
 * Subtotal at single prices, the pair saving (each Version A + Version B of
 * the same design and colour counts as one pair, sizes can differ) and the total.
 */
export function bagTotals(lines: PricedLine[]) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const allPriced = lines.every((l) => l.unitPrice !== null);
  const subtotal = allPriced ? lines.reduce((n, l) => n + (l.unitPrice as number) * l.qty, 0) : null;

  const groups = new Map<string, { design: PricedLine["design"]; a: number; b: number }>();
  for (const l of lines) {
    if (!l.design.hasVersions) continue;
    const key = `${l.slug}:${l.colour}`;
    const g = groups.get(key) ?? { design: l.design, a: 0, b: 0 };
    g[l.version] += l.qty;
    groups.set(key, g);
  }
  let pairs = 0;
  let pairDiscount = 0;
  for (const g of groups.values()) {
    const n = Math.min(g.a, g.b);
    pairs += n;
    pairDiscount += n * pairSaving(g.design);
  }
  const total = subtotal === null ? null : subtotal - pairDiscount;
  return { count, subtotal, pairs, pairDiscount, total };
}
