import "server-only";
import { formatPrice } from "@/lib/format";
import { db } from "@/lib/supabase/admin";

/*
 * Discount codes (docs/08). Checked on the server at every price calculation;
 * the browser never decides a discount. A use is counted when the order is
 * paid (database trigger), so abandoned checkouts don't use up a code.
 */

export type Coupon = {
  id: string;
  code: string;
  kind: "percent" | "flat";
  value: number;
  min_order: number;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  created_at: string;
};

export const COUPON_COLUMNS = "id, code, kind, value, min_order, starts_at, ends_at, max_uses, used_count, active, created_at";

/** "save 10" → "SAVE10". Null when it can't be a code. */
export function normaliseCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{3,20}$/.test(code) ? code : null;
}

export type CouponCheck = { ok: true; code: string; discount: number } | { ok: false; error: string };

/**
 * Whether a code works on an amount (paise, after the pair price), and how much
 * it takes off. The total never drops below ₹1, Razorpay's minimum.
 */
export async function checkCoupon(raw: unknown, amount: number): Promise<CouponCheck> {
  const code = normaliseCode(raw);
  if (!code) return { ok: false, error: "That code isn't valid." };
  const { data: c, error } = await db().from("coupons").select(COUPON_COLUMNS).eq("code", code).maybeSingle<Coupon>();
  if (error) {
    console.error("checkCoupon failed", error.message);
    return { ok: false, error: "Could not check that code. Try again in a moment." };
  }
  const now = Date.now();
  if (!c || !c.active) return { ok: false, error: "That code isn't valid." };
  if (c.starts_at && Date.parse(c.starts_at) > now) return { ok: false, error: "That code isn't active yet." };
  if (c.ends_at && Date.parse(c.ends_at) <= now) return { ok: false, error: "That code has expired." };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { ok: false, error: "That code has been fully used." };
  if (amount < c.min_order) return { ok: false, error: `Spend ${formatPrice(c.min_order)} or more to use ${c.code}.` };

  // Whole rupees only.
  const raw_ = c.kind === "percent" ? Math.floor((amount * c.value) / 100 / 100) * 100 : c.value;
  const discount = Math.max(0, Math.min(raw_, amount - 100));
  if (discount <= 0) return { ok: false, error: "That code doesn't take anything off this order." };
  return { ok: true, code: c.code, discount };
}

export function describeCoupon(c: Pick<Coupon, "kind" | "value" | "min_order">): string {
  const off = c.kind === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`;
  return c.min_order > 0 ? `${off} orders of ${formatPrice(c.min_order)}+` : off;
}
