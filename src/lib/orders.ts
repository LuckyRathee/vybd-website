import "server-only";
import { normalisePhone, validateCheckout, type CheckoutDetails, type FieldErrors } from "@/lib/address";
import { clampQty, MAX_BAG_LINES, type BagLine } from "@/lib/bag";
import { pairSaving, shippingFor } from "@/lib/pricing";
import { checkCoupon } from "@/lib/coupons";
import { db } from "@/lib/supabase/admin";
import { isSize, type Design, type Size, type VersionKey } from "@/lib/types";

/*
 * Server side of the checkout (docs/07). Everything the customer pays is
 * worked out here from the database; prices and totals sent by the browser
 * are never used.
 */

type DesignRow = {
  slug: string;
  name: string;
  price: number | null;
  has_versions: boolean;
  sizes: string[] | null;
  version_a_label: string;
  version_b_label: string;
  design_colours: { id: string; name: string }[];
  variants: { id: string; colour_id: string; version: VersionKey; size: Size; sku: string; stock: number; reserved: number }[];
};

export type OrderLine = {
  variant_id: string;
  quantity: number;
  unit_price: number;
  design_name: string;
  version_label: string;
  size: Size;
  colour_name: string;
  sku: string;
  /** 1 = main address, 2 = second address. */
  parcel?: 1 | 2;
};

export type PricedOrder = {
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  /** Pair price saving; `discount` is this plus the coupon. */
  pair_discount: number;
  coupon_code: string | null;
  coupon_discount: number;
};

export type PriceResult = { ok: true; order: PricedOrder } | { ok: false; error: string; coupon?: boolean };

/** Clean the browser's bag: known shapes only, merged, quantities clamped. */
export function cleanBag(raw: unknown): BagLine[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, BagLine>();
  // Bounded so a crafted request can't make the server loop for long; real bags stop at MAX_BAG_LINES.
  for (const item of raw.slice(0, MAX_BAG_LINES * 5)) {
    if (!item || typeof item !== "object") continue;
    const { slug, colour, version, size, qty } = item as Record<string, unknown>;
    if (typeof slug !== "string" || typeof colour !== "string") continue;
    if (version !== "a" && version !== "b") continue;
    if (!isSize(size)) continue;
    const key = `${slug}:${colour}:${version}:${size}`;
    const prev = merged.get(key);
    const n = clampQty(Number(qty) + (prev?.qty ?? 0));
    merged.set(key, { slug, colour, version, size: size as Size, qty: n });
  }
  return [...merged.values()];
}

export function cleanDetails(raw: unknown): CheckoutDetails {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (k: string, max = 120) => (typeof r[k] === "string" ? (r[k] as string).trim().slice(0, max) : "");
  return {
    name: s("name", 80),
    phone: s("phone", 20),
    email: s("email", 120).toLowerCase(),
    line1: s("line1", 160),
    line2: s("line2", 160),
    city: s("city", 60),
    state: s("state", 60),
    pincode: s("pincode", 6),
  };
}

export function checkDetails(d: CheckoutDetails): FieldErrors {
  return validateCheckout(d);
}

export type SecondAddress = Omit<CheckoutDetails, "email">;

/** The second delivery address, cleaned. Null when the shopper isn't using one. */
export function cleanSecond(raw: unknown): SecondAddress | null {
  if (!raw || typeof raw !== "object") return null;
  const { email: _email, ...rest } = cleanDetails(raw);
  void _email;
  return rest;
}

/** Field errors for the second address (no email asked). */
export function checkSecond(d: SecondAddress): FieldErrors {
  const e = validateCheckout({ ...d, email: "second@example.com" });
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v.replace("your ", "their ")]));
}

/**
 * Splits a priced order into two parcels. `toSecond[i]` says whether bag line i
 * goes to the second address; priced lines are in bag order. Each parcel pays
 * the shipping fee, unless the whole order ships free.
 */
export function splitParcels(order: PricedOrder, toSecond: boolean[]): PriceResult {
  const lines = order.lines.map((l, i) => ({ ...l, parcel: (toSecond[i] ? 2 : 1) as 1 | 2 }));
  const second = lines.filter((l) => l.parcel === 2).length;
  if (second === 0) return { ok: false, error: "Pick at least one item for the second address." };
  if (second === lines.length) return { ok: false, error: "Keep at least one item for your own address, or change the main address." };
  const extra = order.shipping_fee;
  return {
    ok: true,
    order: { ...order, lines, shipping_fee: order.shipping_fee + extra, total: order.total + extra },
  };
}

/** Price the bag from fresh database rows (never the cached catalogue). */
export async function priceBag(bag: BagLine[], coupon?: string | null, retried = false): Promise<PriceResult> {
  if (bag.length === 0) return { ok: false, error: "Your bag is empty." };
  if (bag.length > MAX_BAG_LINES) {
    return {
      ok: false,
      error: `Your bag has ${bag.length} different items. One order can hold up to ${MAX_BAG_LINES}; remove some and try again.`,
    };
  }

  const slugs = [...new Set(bag.map((l) => l.slug))];
  const [{ data, error }, { data: settings, error: settingsError }] = await Promise.all([
    db()
      .from("designs")
      .select(
        "slug, name, price, has_versions, sizes, version_a_label, version_b_label, design_colours(id, name), variants(id, colour_id, version, size, sku, stock, reserved)",
      )
      .eq("status", "live")
      .in("slug", slugs),
    db().from("site_settings").select("shipping_fee, free_shipping_threshold").eq("id", true).maybeSingle(),
  ]);
  if (error) throw new Error(`Could not read prices: ${error.message}`);
  // Never fall back to free shipping because the shipping rule could not be read.
  if (settingsError || !settings) {
    console.error("Could not read shipping settings", settingsError?.message ?? "no settings row");
    return { ok: false, error: "We couldn't work out shipping just now. Your bag is kept. Please try again in a moment." };
  }
  const bySlug = new Map((data as unknown as DesignRow[]).map((d) => [d.slug, d]));

  const lines: OrderLine[] = [];
  const pairs = new Map<string, { a: number; b: number; saving: number }>();

  for (const l of bag) {
    const d = bySlug.get(l.slug);
    if (!d || d.price === null) return { ok: false, error: "Something in your bag is no longer available. Check your bag." };
    if (l.version === "b" && !d.has_versions) return { ok: false, error: "Your bag needs a refresh. Check your bag." };
    const colour = d.design_colours.find((c) => c.name === l.colour);
    const variant = colour && d.variants.find((v) => v.colour_id === colour.id && v.version === l.version && v.size === l.size);
    const label = `${d.name}, ${l.colour}${d.has_versions ? `, ${l.version === "a" ? d.version_a_label : d.version_b_label}` : ""}, size ${l.size}`;
    const offered = !d.sizes?.length || d.sizes.includes(l.size);
    if (!variant || !offered) return { ok: false, error: `${label} is not sold. Remove it from your bag.` };
    const available = variant.stock - variant.reserved;
    if (available < l.qty) {
      // Sizes held by checkouts that were never paid may be overdue: free them and look once more.
      if (!retried) {
        const { data: freed } = await db().rpc("expire_orders");
        if (typeof freed === "number" && freed > 0) return priceBag(bag, coupon, true);
      }
      return {
        ok: false,
        error: available <= 0 ? `${label} just sold out.` : `Only ${available} left of ${label}. Lower the quantity.`,
      };
    }
    lines.push({
      variant_id: variant.id,
      quantity: l.qty,
      unit_price: d.price,
      design_name: d.name,
      version_label: d.has_versions ? (l.version === "a" ? d.version_a_label : d.version_b_label) : "",
      size: l.size,
      colour_name: l.colour,
      sku: variant.sku,
    });
    if (d.has_versions) {
      const key = `${d.slug}:${l.colour}`;
      const saving = pairSaving({ hasVersions: true, price: d.price } as Design);
      const g = pairs.get(key) ?? { a: 0, b: 0, saving };
      g[l.version] += l.qty;
      pairs.set(key, g);
    }
  }

  const subtotal = lines.reduce((n, l) => n + l.unit_price * l.quantity, 0);
  let discount = 0;
  for (const g of pairs.values()) discount += Math.min(g.a, g.b) * g.saving;
  const afterPairs = subtotal - discount;
  // Shipping follows the pair-price total, so a coupon never takes free shipping away.
  const shipping_fee = shippingFor(afterPairs, {
    fee: settings.shipping_fee ?? null,
    freeFrom: settings.free_shipping_threshold ?? null,
  });
  let coupon_code: string | null = null;
  let coupon_discount = 0;
  if (coupon) {
    const c = await checkCoupon(coupon, afterPairs);
    if (!c.ok) return { ok: false, error: c.error, coupon: true };
    coupon_code = c.code;
    coupon_discount = c.discount;
  }
  return {
    ok: true,
    order: {
      lines,
      subtotal,
      discount: discount + coupon_discount,
      pair_discount: discount,
      coupon_code,
      coupon_discount,
      shipping_fee,
      total: afterPairs - coupon_discount + shipping_fee,
    },
  };
}

export function orderRow(d: CheckoutDetails, o: PricedOrder, second?: SecondAddress | null) {
  return {
    ...(second
      ? {
          ship2_name: second.name,
          ship2_phone: normalisePhone(second.phone),
          ship2_line1: second.line1,
          ship2_line2: second.line2,
          ship2_city: second.city,
          ship2_state: second.state,
          ship2_pincode: second.pincode,
        }
      : {}),
    customer_name: d.name,
    phone: normalisePhone(d.phone),
    email: d.email,
    ship_line1: d.line1,
    ship_line2: d.line2,
    ship_city: d.city,
    ship_state: d.state,
    ship_pincode: d.pincode,
    subtotal: o.subtotal,
    discount: o.discount,
    shipping_fee: o.shipping_fee,
    total: o.total,
    coupon_code: o.coupon_code,
  };
}

/** Release an order's reserved stock straight away (gateway failed before payment). */
export async function cancelUnpaid(orderId: string) {
  await db().from("orders").update({ expires_at: new Date(0).toISOString() }).eq("id", orderId).eq("status", "pending_payment");
  await db().rpc("expire_orders");
}
