import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay over its REST API (docs/07). Keys stay on the server; the browser
 * only ever receives the key id, which Razorpay treats as public.
 */

const API = "https://api.razorpay.com/v1";

export function razorpayKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return { keyId, keySecret, ready: Boolean(keyId && keySecret) };
}

/** Taking payments also needs the webhook secret, or payments couldn't be confirmed if the browser drops off. */
export function paymentsReady() {
  return razorpayKeys().ready && Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const { keyId, keySecret, ready } = razorpayKeys();
  if (!ready) throw new Error("Razorpay keys are not set.");
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Razorpay ${path} failed (${res.status}): ${detail.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export type GatewayOrder = { id: string; amount: number; currency: string; status: string };

export function createGatewayOrder(amount: number, receipt: string, notes: Record<string, string>) {
  return call<GatewayOrder>("/orders", { method: "POST", body: { amount, currency: "INR", receipt, notes } });
}

export type GatewayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string | null;
  /** Total refunded so far, in paise. */
  amount_refunded?: number;
};

export type GatewayRefund = { id: string; payment_id: string; amount: number; status: "pending" | "processed" | "failed" };

export function fetchRefund(refundId: string) {
  return call<GatewayRefund>(`/refunds/${encodeURIComponent(refundId)}`);
}

export function fetchPayment(paymentId: string) {
  return call<GatewayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

/** Captures an authorized payment (only needed when the account is set to manual capture). */
export function capturePayment(paymentId: string, amount: number) {
  return call<GatewayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount, currency: "INR" },
  });
}

function hmacMatches(payload: string, secret: string, signature: string) {
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout result signature: HMAC of "order_id|payment_id" with the key secret. */
export function checkoutSignatureValid(gatewayOrderId: string, paymentId: string, signature: string) {
  const { keySecret } = razorpayKeys();
  return Boolean(keySecret) && hmacMatches(`${gatewayOrderId}|${paymentId}`, keySecret, signature);
}

/** Webhook signature: HMAC of the raw request body with the webhook secret. */
export function webhookSignatureValid(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  return Boolean(secret) && hmacMatches(rawBody, secret, signature);
}
