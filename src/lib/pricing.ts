import type { Design } from "@/lib/types";

/**
 * Pair pricing (decided 2026-12-03): one hoodie is the design's price; Version A
 * and Version B of the same design bought together cost PAIR_PRICE.
 * The server must recompute this when orders are created; never trust the browser.
 */
export const PAIR_PRICE = 449900; // paise (₹4,499)

/** Price for both versions together, or null if the design has no price or no versions. */
export function pairPrice(design: Design): number | null {
  if (!design.hasVersions || design.price === null) return null;
  return Math.min(PAIR_PRICE, design.price * 2);
}

/** Saving per pair compared with buying the two hoodies separately. */
export function pairSaving(design: Design): number {
  const pair = pairPrice(design);
  return pair === null || design.price === null ? 0 : design.price * 2 - pair;
}

/** Shipping settings from the admin, in paise. Empty fee = free shipping. */
export type ShippingRule = { fee: number | null; freeFrom: number | null };

/** Shipping charge for a bag total. Shared by the checkout page and the server. */
export function shippingFor(total: number, rule: ShippingRule): number {
  if (!rule.fee) return 0;
  if (rule.freeFrom !== null && total >= rule.freeFrom) return 0;
  return rule.fee;
}
