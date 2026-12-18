import "server-only";
import { assignAwb, createOrder, generateLabel, requestPickup, shiprocketKeys, type ShiprocketOrder } from "@/lib/shiprocket";
import { suggestedLink } from "@/lib/shipping";
import { db } from "@/lib/supabase/admin";

/**
 * Books a packed order's parcels with Shiprocket: creates the order there, gets a
 * courier and tracking number, books the pickup and fetches the label. Each step is
 * saved as it finishes, so a failed booking can be run again and carries on where it
 * stopped instead of booking twice.
 */

export type ShiprocketConfig = {
  pickup: string;
  weightG: number;
  length: number;
  breadth: number;
  height: number;
};

/** Shiprocket settings, or null while it isn't set up (no login, or no pickup location). */
export async function shiprocketConfig(): Promise<ShiprocketConfig | null> {
  if (!shiprocketKeys().ready) return null;
  const { data } = await db()
    .from("site_settings")
    .select("shiprocket_pickup, parcel_weight_g, box_length_cm, box_breadth_cm, box_height_cm")
    .eq("id", true)
    .maybeSingle();
  if (!data?.shiprocket_pickup) return null;
  return {
    pickup: data.shiprocket_pickup,
    weightG: data.parcel_weight_g,
    length: data.box_length_cm,
    breadth: data.box_breadth_cm,
    height: data.box_height_cm,
  };
}

type Line = { design_name: string; version_label: string; colour_name: string; size: string; quantity: number; unit_price: number; sku: string; parcel: number };

type OrderRow = Record<string, unknown> & {
  id: string;
  number: string;
  status: string;
  email: string;
  paid_at: string | null;
  created_at: string;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  ship2_name: string | null;
  order_lines: Line[];
};

/** Column names for parcel 1 or parcel 2. */
function cols(parcel: 1 | 2) {
  const p = parcel === 1 ? "" : "parcel2_";
  return {
    srOrder: `${p}sr_order_id`,
    srShipment: `${p}sr_shipment_id`,
    stage: `${p}sr_stage`,
    label: `${p}sr_label_url`,
    courier: `${p}courier`,
    tracking: `${p}tracking_number`,
    trackingUrl: `${p}tracking_url`,
  };
}

const rupees = (paise: number) => Math.round(paise) / 100;

/** "2026-12-18 14:05" in India time, as Shiprocket wants it. */
function istDate(iso: string) {
  const d = new Date(new Date(iso).getTime() + 330 * 60 * 1000).toISOString();
  return `${d.slice(0, 10)} ${d.slice(11, 16)}`;
}

function buildOrder(o: OrderRow, parcel: 1 | 2, lines: Line[], cfg: ShiprocketConfig, parcels: number): ShiprocketOrder {
  const a =
    parcel === 1
      ? { name: o.customer_name, phone: o.phone, line1: o.ship_line1, line2: o.ship_line2, city: o.ship_city, state: o.ship_state, pin: o.ship_pincode }
      : { name: o.ship2_name, phone: o.ship2_phone, line1: o.ship2_line1, line2: o.ship2_line2, city: o.ship2_city, state: o.ship2_state, pin: o.ship2_pincode };
  const [first, ...rest] = String(a.name).trim().split(/\s+/);
  const units = lines.reduce((n, l) => n + l.quantity, 0);
  const itemsTotal = lines.reduce((n, l) => n + l.unit_price * l.quantity, 0);
  // The order's discount and shipping fee, shared between its parcels.
  const discount = o.subtotal > 0 ? (o.discount * itemsTotal) / o.subtotal : 0;

  return {
    order_id: parcel === 1 ? o.number : `${o.number}-2`,
    order_date: istDate(o.paid_at ?? o.created_at),
    pickup_location: cfg.pickup,
    billing_customer_name: first,
    billing_last_name: rest.join(" "),
    billing_address: String(a.line1),
    billing_address_2: String(a.line2 ?? ""),
    billing_city: String(a.city),
    billing_pincode: String(a.pin),
    billing_state: String(a.state),
    billing_country: "India",
    billing_email: o.email,
    billing_phone: String(a.phone),
    shipping_is_billing: true,
    order_items: lines.map((l) => ({
      name: `${l.design_name} (${[l.colour_name, l.version_label].filter(Boolean).join(", ")}) - ${l.size}`.slice(0, 200),
      sku: l.sku,
      units: l.quantity,
      selling_price: rupees(l.unit_price),
      discount: 0,
      tax: 0,
      hsn: "6110",
    })),
    payment_method: "Prepaid",
    shipping_charges: rupees(o.shipping_fee / parcels),
    total_discount: rupees(discount),
    sub_total: rupees(itemsTotal),
    length: cfg.length,
    breadth: cfg.breadth,
    height: cfg.height * units,
    weight: (cfg.weightG * units) / 1000,
  };
}

async function save(orderId: string, fields: Record<string, unknown>) {
  const { error } = await db().from("orders").update(fields).eq("id", orderId);
  if (error) throw new Error(`Saving the booking failed: ${error.message}`);
}

/** Runs the steps a parcel still needs. Returns a note for staff, or throws. */
async function bookParcel(o: OrderRow, parcel: 1 | 2, cfg: ShiprocketConfig, parcels: number): Promise<string | null> {
  const c = cols(parcel);
  const lines = o.order_lines.filter((l) => (l.parcel === 2 ? 2 : 1) === parcel);
  let stage = o[c.stage] as string | null;
  // Tracking typed in by hand means staff booked this parcel themselves.
  if (!stage && o[c.tracking]) return null;
  if (!lines.length) return null;
  let shipmentId = o[c.srShipment] as number | null;
  let note: string | null = null;

  if (!stage || !shipmentId) {
    const r = await createOrder(buildOrder(o, parcel, lines, cfg, parcels));
    shipmentId = r.shipmentId;
    stage = "created";
    await save(o.id, { [c.srOrder]: r.orderId, [c.srShipment]: r.shipmentId, [c.stage]: stage });
  }
  if (stage === "created") {
    const r = await assignAwb(shipmentId);
    stage = "awb";
    await save(o.id, {
      [c.courier]: r.courier.slice(0, 60),
      [c.tracking]: r.awb,
      [c.trackingUrl]: suggestedLink("Shiprocket", r.awb) || null,
      [c.stage]: stage,
    });
  }
  if (stage === "awb") {
    try {
      await requestPickup(shipmentId);
    } catch (e) {
      // A pickup already booked for this parcel counts as done.
      if (!/already/i.test(e instanceof Error ? e.message : "")) throw e;
    }
    await save(o.id, { [c.stage]: "pickup" });
  }
  if (!o[c.label]) {
    try {
      await save(o.id, { [c.label]: await generateLabel(shipmentId) });
    } catch (e) {
      note = `The label isn't ready yet (${e instanceof Error ? e.message : e}); download it from Shiprocket.`;
    }
  }
  return note;
}

/**
 * Books every parcel of a packed order that isn't booked yet.
 * Returns what to tell staff. On failure the order is flagged for attention.
 */
export async function bookShipments(orderId: string): Promise<{ ok: string } | { error: string }> {
  const cfg = await shiprocketConfig();
  if (!cfg) return { error: "Shiprocket isn't set up. Add the login on the server and the pickup location in Settings." };

  // Only one booking at a time per order; a stuck one is let go after 3 minutes.
  const staleBefore = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  const { data: claimed, error: claimError } = await db()
    .from("orders")
    .update({ sr_started_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "packed")
    .or(`sr_started_at.is.null,sr_started_at.lt.${staleBefore}`)
    .select("*, order_lines(design_name, version_label, colour_name, size, quantity, unit_price, sku, parcel)");
  if (claimError) return { error: `Could not start the booking: ${claimError.message}` };
  const o = claimed?.[0] as OrderRow | undefined;
  if (!o) return { error: "Only packed orders are booked, and not while a booking is already running." };

  const parcels = o.ship2_name ? 2 : 1;
  const notes: string[] = [];
  try {
    for (const parcel of parcels === 2 ? ([1, 2] as const) : ([1] as const)) {
      try {
        const note = await bookParcel(o, parcel, cfg, parcels);
        if (note) notes.push(parcels === 2 ? `Parcel ${parcel}: ${note}` : note);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error("Shiprocket booking failed", o.number, parcel, msg);
        const where = parcels === 2 ? ` (parcel ${parcel})` : "";
        await db()
          .from("orders")
          .update({ attention: `Shiprocket booking stopped${where}: ${msg}`.slice(0, 500) })
          .eq("id", orderId);
        return { error: `Shiprocket booking stopped${where}: ${msg}. Fix it and press “Book with Shiprocket” again.` };
      }
    }
  } finally {
    await db().from("orders").update({ sr_started_at: null }).eq("id", orderId);
  }
  // A booking that went through clears the warning an earlier failed try left.
  await db().from("orders").update({ attention: null }).eq("id", orderId).like("attention", "Shiprocket booking stopped%");
  return { ok: ["Booked with Shiprocket: courier assigned and pickup requested.", ...notes].join(" ") };
}
