/*
 * Couriers and order tracking (docs/12). Shared by the admin, the track page
 * and the order page. No server-only imports: client components use it too.
 */

export const COURIERS = [
  "Delhivery",
  "Shiprocket",
  "Blue Dart",
  "DTDC",
  "Ekart",
  "Xpressbees",
  "Ecom Express",
  "Shadowfax",
  "India Post",
] as const;

/** Couriers whose tracking page takes the tracking number in the address. */
const TRACKING_PAGE: Record<string, (awb: string) => string> = {
  Delhivery: (awb) => `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}`,
  Shiprocket: (awb) => `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`,
};

/** The link staff saved, else one built from the courier and tracking number. */
export function trackingLink(courier: string | null, awb: string | null, saved: string | null): string | null {
  if (saved && /^https:\/\//.test(saved)) return saved;
  if (courier && awb && TRACKING_PAGE[courier]) return TRACKING_PAGE[courier](awb);
  return null;
}

export function suggestedLink(courier: string, awb: string): string {
  return courier && awb && TRACKING_PAGE[courier] ? TRACKING_PAGE[courier](awb) : "";
}

export const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  expired: "Not paid",
  payment_review: "Checking stock",
  paid: "Order placed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

/** What a shopper may see about an order's journey: no address beyond the city, no prices. */
export type Tracking = {
  number: string;
  status: string;
  city: string;
  items: { name: string; detail: string; quantity: number; parcel: 1 | 2 }[];
  /** The second parcel of a two-address order (city only), else null. */
  parcel2: { city: string; courier: string | null; trackingNumber: string | null; trackingUrl: string | null } | null;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  expectedDelivery: string | null;
  steps: { label: string; at: string | null }[];
  updates: { message: string; location: string; at: string }[];
};

export const TRACKING_COLUMNS =
  "id, number, status, ship_city, courier, tracking_number, tracking_url, expected_delivery, paid_at, packed_at, shipped_at, delivered_at, cancelled_at, refunded_at, ship2_city, parcel2_courier, parcel2_tracking_number, parcel2_tracking_url, order_lines(design_name, version_label, colour_name, size, quantity, parcel), order_updates(message, location, created_at)";

type Row = {
  number: string;
  status: string;
  ship_city: string;
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  expected_delivery: string | null;
  paid_at: string | null;
  packed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  refunded_at: string | null;
  ship2_city?: string | null;
  parcel2_courier?: string | null;
  parcel2_tracking_number?: string | null;
  parcel2_tracking_url?: string | null;
  order_lines: { design_name: string; version_label: string; colour_name: string; size: string; quantity: number; parcel?: number }[] | null;
  order_updates: { message: string; location: string; created_at: string }[] | null;
};

export function toTracking(o: Row): Tracking {
  const stopped = o.status === "cancelled" || o.status === "refunded";
  const steps: Tracking["steps"] = stopped
    ? [
        { label: "Order placed", at: o.paid_at },
        { label: STATUS_LABEL[o.status], at: o.status === "cancelled" ? o.cancelled_at : (o.refunded_at ?? o.cancelled_at) },
      ]
    : [
        { label: "Order placed", at: o.paid_at },
        { label: "Packed", at: o.packed_at },
        { label: "Shipped", at: o.shipped_at },
        { label: "Delivered", at: o.delivered_at },
      ];
  return {
    number: o.number,
    status: o.status,
    city: o.ship_city,
    items: (o.order_lines ?? []).map((l) => ({
      name: l.design_name,
      detail: [l.colour_name, l.version_label, `Size ${l.size}`].filter(Boolean).join(" · "),
      quantity: l.quantity,
      parcel: (l.parcel === 2 ? 2 : 1) as 1 | 2,
    })),
    parcel2: o.ship2_city
      ? {
          city: o.ship2_city,
          courier: o.parcel2_courier ?? null,
          trackingNumber: o.parcel2_tracking_number ?? null,
          trackingUrl: trackingLink(o.parcel2_courier ?? null, o.parcel2_tracking_number ?? null, o.parcel2_tracking_url ?? null),
        }
      : null,
    courier: o.courier,
    trackingNumber: o.tracking_number,
    trackingUrl: trackingLink(o.courier, o.tracking_number, o.tracking_url),
    expectedDelivery: o.expected_delivery,
    steps,
    updates: (o.order_updates ?? [])
      .map((u) => ({ message: u.message, location: u.location, at: u.created_at }))
      .sort((a, b) => b.at.localeCompare(a.at)),
  };
}

export const when = (t: string) =>
  new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export const day = (d: string) =>
  new Date(`${d}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
