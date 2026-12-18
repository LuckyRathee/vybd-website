import { revalidatePath } from "next/cache";
import { webhookTokenValid } from "@/lib/shiprocket";
import { db } from "@/lib/supabase/admin";

/**
 * Shiprocket's tracking webhook. Its address may not contain "shiprocket", "sr"
 * or "kr", hence /api/courier/updates. Shiprocket sends the token set in its
 * dashboard as x-api-key; it must match SHIPROCKET_WEBHOOK_TOKEN.
 *
 * Each new courier status is saved on the order. Pickup moves a packed order to
 * shipped, delivery moves it to delivered, the main steps become updates the
 * shopper sees on the tracking page, and returns flag the order for staff.
 * Parcel 2 of a two-address order only posts updates: parcel 1 sets the order's status.
 */

type Payload = {
  awb?: string | number;
  current_status?: string;
  shipment_status?: string;
  etd?: string;
  scans?: { date?: string; activity?: string; location?: string }[];
};

const PICKED_UP = new Set([
  "PICKED UP",
  "SHIPPED",
  "IN TRANSIT",
  "OUT FOR DELIVERY",
  "REACHED AT DESTINATION HUB",
  "REACHED DESTINATION HUB",
  "IN TRANSIT-AT DESTINATION HUB",
  "DELAYED",
  "UNDELIVERED",
  "MISROUTED",
]);

/** What the shopper reads for the steps worth telling them about. */
const SHOPPER_NOTE: Record<string, string> = {
  "PICKED UP": "Picked up by the courier",
  SHIPPED: "Picked up by the courier",
  "IN TRANSIT": "On the way",
  "REACHED AT DESTINATION HUB": "Reached your city's delivery hub",
  "REACHED DESTINATION HUB": "Reached your city's delivery hub",
  "OUT FOR DELIVERY": "Out for delivery",
  UNDELIVERED: "Delivery attempted. The courier will try again",
  DELIVERED: "Delivered",
};

const ok = () => Response.json({ ok: true });

export async function POST(req: Request) {
  if (!process.env.SHIPROCKET_WEBHOOK_TOKEN) return new Response("Webhook token not set", { status: 503 });
  if (!webhookTokenValid(req.headers.get("x-api-key") ?? "")) return new Response("Unauthorized", { status: 401 });

  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return new Response("Bad payload", { status: 400 });
  }
  // AWBs are letters, digits and dashes; anything else can't match and mustn't reach the filter.
  const awb = String(body.awb ?? "").trim().replace(/[^A-Za-z0-9-]/g, "").slice(0, 80);
  const status = String(body.current_status ?? body.shipment_status ?? "").trim().toUpperCase().slice(0, 80);
  // Shiprocket's "test" button and unknown parcels get a plain 200, so it keeps the webhook on.
  if (!awb || !status) return ok();

  const { data: rows } = await db()
    .from("orders")
    .select("id, status, tracking_number, ship2_name, sr_status, parcel2_sr_status")
    .or(`tracking_number.eq.${awb},parcel2_tracking_number.eq.${awb}`)
    .limit(1);
  const o = rows?.[0];
  if (!o) return ok();

  const parcel = o.tracking_number === awb ? 1 : 2;
  const prev = parcel === 1 ? o.sr_status : o.parcel2_sr_status;
  if (prev === status) return ok();

  const now = new Date().toISOString();
  const statusField = parcel === 1 ? "sr_status" : "parcel2_sr_status";
  const fields: Record<string, unknown> = { [statusField]: status };
  if (parcel === 1 && body.etd && /^\d{4}-\d{2}-\d{2}/.test(body.etd)) fields.expected_delivery = body.etd.slice(0, 10);
  if (status.startsWith("RTO") || status === "LOST" || status === "DAMAGED" || status === "DESTROYED") {
    fields.attention = `Courier reports ${status}${parcel === 2 ? " for parcel 2" : ""} (AWB ${awb}). Check in Shiprocket.`;
  }
  const { error } = await db().from("orders").update(fields).eq("id", o.id);
  if (error) return new Response("Could not save", { status: 500 });

  // Order status follows parcel 1. Conditional updates: a status staff already moved stays put.
  if (parcel === 1 && PICKED_UP.has(status)) {
    await db().from("orders").update({ status: "shipped", shipped_at: now }).eq("id", o.id).eq("status", "packed");
  }
  if (parcel === 1 && status === "DELIVERED") {
    await db().from("orders").update({ status: "delivered", shipped_at: now, delivered_at: now }).eq("id", o.id).eq("status", "packed");
    await db().from("orders").update({ status: "delivered", delivered_at: now }).eq("id", o.id).eq("status", "shipped");
  }

  const note = SHOPPER_NOTE[status];
  if (note) {
    const scans = (body.scans ?? []).filter((s) => s.date).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const location = String(scans[0]?.location ?? "").slice(0, 80);
    const message = o.ship2_name ? `Parcel ${parcel}: ${note}` : note;
    await db().from("order_updates").insert({ order_id: o.id, message, location, created_by: null });
  }

  revalidatePath(`/admin/orders/${o.id}`);
  return ok();
}
