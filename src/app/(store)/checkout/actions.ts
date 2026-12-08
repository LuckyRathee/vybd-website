"use server";

import { updateTag } from "next/cache";
import type { FieldErrors } from "@/lib/address";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { cancelUnpaid, checkDetails, cleanBag, cleanDetails, orderRow, priceBag } from "@/lib/orders";
import {
  capturePayment,
  checkoutSignatureValid,
  createGatewayOrder,
  fetchPayment,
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
  | { ok: false; error: string; fieldErrors?: FieldErrors };

/**
 * Step 2–3 of docs/07: check the bag and details, price everything on the
 * server, create the order with stock reserved, and open a Razorpay order for
 * exactly that amount.
 */
export async function startPayment(rawBag: unknown, rawDetails: unknown): Promise<StartResult> {
  if (!hasDatabase() || !razorpayKeys().ready) return { ok: false, error: "Payments are not switched on yet." };

  const details = cleanDetails(rawDetails);
  const fieldErrors = checkDetails(details);
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: "Check the highlighted details.", fieldErrors };

  const priced = await priceBag(cleanBag(rawBag));
  if (!priced.ok) return priced;
  const order = priced.order;

  const { data, error } = await db().rpc("place_order", { p_order: orderRow(details, order), p_lines: order.lines });
  if (error) {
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

export type ConfirmResult = { ok: true; number: string; accessKey: string } | { ok: false; error: string };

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
  const fail = { ok: false as const, error: "We could not confirm the payment yet. If money left your account, your order is safe: it updates automatically within a few minutes." };
  if (typeof orderId !== "string" || typeof accessKey !== "string" || typeof paymentId !== "string" || typeof signature !== "string") return fail;

  const { data: order } = await db()
    .from("orders")
    .select("id, number, access_key, total, payments(gateway_order_id)")
    .eq("id", orderId)
    .eq("access_key", accessKey)
    .maybeSingle();
  const gatewayOrderId = (order?.payments as { gateway_order_id: string }[] | undefined)?.[0]?.gateway_order_id;
  if (!order || !gatewayOrderId) return fail;
  if (!checkoutSignatureValid(gatewayOrderId, paymentId, signature)) return { ok: false, error: "Payment could not be verified." };

  try {
    let payment = await fetchPayment(paymentId);
    if (payment.order_id !== gatewayOrderId) return { ok: false, error: "Payment could not be verified." };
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
