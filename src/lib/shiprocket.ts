import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Shiprocket over its REST API. Logs in with an API user (Shiprocket: Settings ->
 * API -> Configure, a separate login from the owner's) and keeps the token in
 * memory; Shiprocket tokens last 10 days, so a fresh one is taken after 9.
 */

const API = "https://apiv2.shiprocket.in/v1/external";
const TOKEN_LIFE_MS = 9 * 24 * 60 * 60 * 1000;

let token: { value: string; until: number } | null = null;

export function shiprocketKeys() {
  const email = process.env.SHIPROCKET_EMAIL ?? "";
  const password = process.env.SHIPROCKET_PASSWORD ?? "";
  return { email, password, ready: Boolean(email && password) };
}

async function login(): Promise<string> {
  const { email, password, ready } = shiprocketKeys();
  if (!ready) throw new Error("Shiprocket login is not set.");
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { token?: string; message?: string };
  if (!res.ok || !body.token) throw new Error(`Shiprocket login failed (${res.status}): ${body.message ?? "no token"}`);
  token = { value: body.token, until: Date.now() + TOKEN_LIFE_MS };
  return body.token;
}

/** Shiprocket's reason for a failed call, in words staff can act on. */
function reason(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const b = body as { message?: unknown; errors?: unknown };
  const parts: string[] = [];
  if (typeof b.message === "string") parts.push(b.message);
  if (b.errors && typeof b.errors === "object") {
    for (const v of Object.values(b.errors as Record<string, unknown>)) parts.push(Array.isArray(v) ? v.join(" ") : String(v));
  }
  return parts.join(" ").slice(0, 300);
}

async function call<T>(path: string, body?: unknown, retried = false): Promise<T> {
  const auth = token && token.until > Date.now() ? token.value : await login();
  const res = await fetch(`${API}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (res.status === 401 && !retried) {
    token = null;
    return call<T>(path, body, true);
  }
  const json = (await res.json().catch(() => ({}))) as T;
  if (!res.ok) throw new Error(reason(json) || `Shiprocket ${path} failed (${res.status})`);
  return json;
}

export type ShiprocketOrder = {
  order_id: string;
  order_date: string;
  pickup_location: string;
  billing_customer_name: string;
  billing_last_name: string;
  billing_address: string;
  billing_address_2: string;
  billing_city: string;
  billing_pincode: string;
  billing_state: string;
  billing_country: "India";
  billing_email: string;
  billing_phone: string;
  shipping_is_billing: true;
  order_items: { name: string; sku: string; units: number; selling_price: number; discount: number; tax: number; hsn: string }[];
  payment_method: "Prepaid";
  shipping_charges: number;
  total_discount: number;
  sub_total: number;
  length: number;
  breadth: number;
  height: number;
  weight: number;
};

/** Creates the order in Shiprocket. Returns its order and shipment ids. */
export async function createOrder(order: ShiprocketOrder) {
  const r = await call<{ order_id?: number; shipment_id?: number; status?: string; message?: string }>("/orders/create/adhoc", order);
  if (!r.order_id || !r.shipment_id) throw new Error(r.message || "Shiprocket did not return a shipment.");
  return { orderId: r.order_id, shipmentId: r.shipment_id };
}

/** Assigns a courier and tracking number (AWB). Shiprocket picks the courier by the account's rules. */
export async function assignAwb(shipmentId: number) {
  const r = await call<{
    awb_assign_status?: number;
    message?: string;
    response?: { data?: { awb_code?: string; courier_name?: string; awb_assign_error?: string } };
  }>("/courier/assign/awb", { shipment_id: shipmentId });
  const d = r.response?.data;
  if (r.awb_assign_status !== 1 || !d?.awb_code) {
    throw new Error(d?.awb_assign_error || r.message || "Shiprocket could not assign a courier.");
  }
  return { awb: d.awb_code, courier: d.courier_name || "Shiprocket" };
}

/** Asks the courier to collect the parcel from the pickup location. */
export async function requestPickup(shipmentId: number) {
  const r = await call<{ pickup_status?: number; message?: string; response?: { pickup_scheduled_date?: string } }>(
    "/courier/generate/pickup",
    { shipment_id: [shipmentId] },
  );
  if (r.pickup_status !== 1) throw new Error(r.message || "Shiprocket could not book a pickup.");
  return { date: r.response?.pickup_scheduled_date ?? null };
}

/** A printable shipping label. */
export async function generateLabel(shipmentId: number) {
  const r = await call<{ label_created?: number; label_url?: string; response?: string }>("/courier/generate/label", {
    shipment_id: [shipmentId],
  });
  if (r.label_created !== 1 || !r.label_url) throw new Error(r.response || "Shiprocket could not make the label.");
  return r.label_url;
}

/** Shiprocket's webhook sends the token set in its dashboard in the x-api-key header. */
export function webhookTokenValid(sent: string): boolean {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN ?? "";
  if (!expected || !sent) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
