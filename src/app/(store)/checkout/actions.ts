"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import type { FieldErrors } from "@/lib/address";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import {
  cancelUnpaid,
  checkDetails,
  checkSecond,
  cleanBag,
  cleanDetails,
  cleanSecond,
  orderRow,
  priceBag,
  splitParcels,
} from "@/lib/orders";
import {
  capturePayment,
  checkoutSignatureValid,
  createGatewayOrder,
  fetchPayment,
  paymentsReady,
  razorpayKeys,
} from "@/lib/razorpay";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";

export type StartResult =
  | {
      ok: true;
      orderId: string;
      accessKey: string;
      number: string;
      gatewayOrderId: string;
      keyId: string;
      amount: number;
      expiresAt: string;
    }
  | { ok: false; error: string; fieldErrors?: FieldErrors; secondErrors?: FieldErrors; coupon?: boolean };

/** Items going to a second address: the address, and the bag lines ("slug:colour:version:size") sent there. */
export type SecondDelivery = { address: unknown; lines: string[] };

export type CouponResult = { ok: true; code: string; discount: number } | { ok: false; error: string };

/* A few code tries per visitor every 10 minutes, so codes can't be guessed in bulk. */
const codeTries = new Map<string, number[]>();
function codeTryAllowed(key: string): boolean {
  const now = Date.now();
  const recent = (codeTries.get(key) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  codeTries.set(key, recent);
  if (codeTries.size > 5000) codeTries.clear();
  return recent.length <= 15;
}

/** Checks a discount code against the bag, priced on the server. */
export async function applyCoupon(rawBag: unknown, rawCode: unknown): Promise<CouponResult> {
  if (!hasDatabase()) return { ok: false, error: "Codes can't be used yet." };
  const code = typeof rawCode === "string" ? rawCode.slice(0, 40) : "";
  if (!code.trim()) return { ok: false, error: "Enter a code." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!codeTryAllowed(ip)) return { ok: false, error: "Too many tries. Wait a few minutes and try again." };
  const priced = await priceBag(cleanBag(rawBag), code);
  if (!priced.ok) return { ok: false, error: priced.error };
  return { ok: true, code: priced.order.coupon_code!, discount: priced.order.coupon_discount };
}

/**
 * Step 2–3 of docs/07: check the bag and details, price everything on the
 * server, create the order with stock reserved, and open a Razorpay order for
 * exactly that amount.
 */
export async function startPayment(
  rawBag: unknown,
  rawDetails: unknown,
  rawCoupon?: unknown,
  rawSecond?: SecondDelivery | null,
): Promise<StartResult> {
  if (!hasDatabase() || !paymentsReady()) return { ok: false, error: "Payments are not switched on yet." };

  const details = cleanDetails(rawDetails);
  const fieldErrors = checkDetails(details);
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: "Check the highlighted details.", fieldErrors };

  const second = rawSecond ? cleanSecond(rawSecond.address) : null;
  if (second) {
    const secondErrors = checkSecond(second);
    if (Object.keys(secondErrors).length > 0) {
      return { ok: false, error: "Check the second address.", secondErrors };
    }
  }

  const bag = cleanBag(rawBag);
  const coupon = typeof rawCoupon === "string" && rawCoupon.trim() ? rawCoupon.slice(0, 40) : null;
  let priced = await priceBag(bag, coupon);
  if (!priced.ok) return priced;
  if (second) {
    const keys = new Set(Array.isArray(rawSecond?.lines) ? rawSecond.lines.filter((k) => typeof k === "string") : []);
    priced = splitParcels(priced.order, bag.map((l) => keys.has(`${l.slug}:${l.colour}:${l.version}:${l.size}`)));
    if (!priced.ok) return priced;
  }
  const order = priced.order;

  const { data, error } = await db().rpc("place_order", { p_order: orderRow(details, order, second), p_lines: order.lines });
  if (error) {
    if (/coupon_used_up/.test(error.message))
      return { ok: false, error: "That code has just been fully used. Remove it to check out." };
    if (/coupon_unavailable/.test(error.message))
      return { ok: false, error: "That code is no longer active. Remove it to check out." };
    if (/out_of_stock/.test(error.message)) {
      updateTag(CATALOGUE_TAG);
      return { ok: false, error: "A size in your bag just sold out. Check your bag and try again." };
    }
    console.error("place_order failed", error.message);
    return { ok: false, error: "Could not create your order. Try again in a moment." };
  }
  const placed = (Array.isArray(data) ? data[0] : data) as {
    id: string;
    number: string;
    access_key: string;
    expires_at: string;
  };
  updateTag(CATALOGUE_TAG);

  try {
    const gateway = await createGatewayOrder(order.total, placed.number, { order_number: placed.number });
    const { error: payErr } = await db()
      .from("payments")
      .insert({ order_id: placed.id, gateway_order_id: gateway.id, amount: order.total });
    if (payErr) throw new Error(payErr.message);
    return {
      ok: true,
      orderId: placed.id,
      accessKey: placed.access_key,
      number: placed.number,
      gatewayOrderId: gateway.id,
      keyId: razorpayKeys().keyId,
      amount: order.total,
      expiresAt: placed.expires_at,
    };
  } catch (e) {
    console.error("Razorpay order failed", e instanceof Error ? e.message : e);
    await cancelUnpaid(placed.id);
    updateTag(CATALOGUE_TAG);
    return { ok: false, error: "The payment service did not respond. Nothing was charged. Try again." };
  }
}

/** "unverified": the browser's result failed its checks; "pending": not confirmed yet, the webhook will finish it. */
export type ConfirmResult =
  | { ok: true; number: string; accessKey: string }
  | { ok: false; reason: "unverified" | "pending"; error: string };

/**
 * Step 6 of docs/07: the browser hands over Razorpay's result. The signature
 * is checked against the gateway order stored for this order (not the one the
 * browser sends), then the payment itself is read back from Razorpay.
 */
export async function confirmPayment(
  orderId: string,
  accessKey: string,
  paymentId: string,
  signature: string,
): Promise<ConfirmResult> {
  const fail = { ok: false as const, reason: "pending" as const, error: "We could not confirm the payment yet. If money left your account, your order is safe: it updates automatically within a few minutes." };
  if (typeof orderId !== "string" || typeof accessKey !== "string" || typeof paymentId !== "string" || typeof signature !== "string") return fail;

  const { data: order } = await db()
    .from("orders")
    .select("id, number, access_key, total, payments(gateway_order_id)")
    .eq("id", orderId)
    .eq("access_key", accessKey)
    .maybeSingle();
  const gatewayOrderId = (order?.payments as { gateway_order_id: string }[] | undefined)?.[0]?.gateway_order_id;
  if (!order || !gatewayOrderId) return fail;
  if (!checkoutSignatureValid(gatewayOrderId, paymentId, signature)) return { ok: false, reason: "unverified", error: "Payment could not be verified." };

  try {
    let payment = await fetchPayment(paymentId);
    if (payment.order_id !== gatewayOrderId) return { ok: false, reason: "unverified", error: "Payment could not be verified." };
    if (payment.status === "authorized") payment = await capturePayment(paymentId, payment.amount);
    if (payment.status !== "captured") return fail;

    const { data: result, error } = await db().rpc("mark_order_paid", {
      p_gateway_order_id: gatewayOrderId,
      p_payment_id: payment.id,
      p_amount: payment.amount,
      p_method: payment.method,
      p_event: null,
    });
    if (error) throw new Error(error.message);
    if (result === "amount_mismatch" || result === "not_found") return fail;
    updateTag(CATALOGUE_TAG);
    return { ok: true, number: order.number, accessKey: order.access_key };
  } catch (e) {
    console.error("confirmPayment failed", e instanceof Error ? e.message : e);
    return fail;
  }
}
