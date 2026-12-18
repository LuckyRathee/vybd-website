"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { fetchPayment, fetchRefund } from "@/lib/razorpay";
import { bookShipments, shiprocketConfig } from "@/lib/shiprocket-booking";
import { db } from "@/lib/supabase/admin";

/* Order handling from the admin (docs/08). Every action re-checks the staff login. */

const NEXT: Record<string, string[]> = {
  payment_review: ["refunded"],
  paid: ["packed", "cancelled", "refunded"],
  packed: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: ["refunded"],
};

export async function updateOrderStatus(orderId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const to = String(form.get("to") ?? "");

  const { data: order } = await db().from("orders").select("id, status").eq("id", orderId).maybeSingle();
  if (!order) return { error: "Order not found." };
  if (!NEXT[order.status]?.includes(to)) return { error: `A ${order.status.replace("_", " ")} order cannot be marked ${to}.` };

  const now = new Date().toISOString();
  let error: { message: string } | null = null;
  // Rows changed by a conditional update; 0 means someone else changed the order first.
  let changed = 1;

  /** Moves the order on only if it is still in the status this form was shown for. */
  const advance = async (fields: Record<string, unknown>) => {
    const res = await db().from("orders").update(fields).eq("id", orderId).eq("status", order.status).select("id");
    error = res.error;
    changed = res.data?.length ?? 0;
  };

  if (to === "packed") {
    await advance({ status: "packed", packed_at: now });
  } else if (to === "shipped") {
    const shipment = readShipment(form);
    if ("error" in shipment) return shipment;
    await advance({ status: "shipped", shipped_at: now, ...shipment });
  } else if (to === "delivered") {
    await advance({ status: "delivered", delivered_at: now });
  } else if (to === "cancelled") {
    const { data: ok, error: e } = await db().rpc("cancel_order", { p_order_id: orderId, p_admin: staff.id });
    error = e;
    changed = ok ? 1 : 0;
    if (!error && ok) updateTag(CATALOGUE_TAG);
  } else if (to === "refunded") {
    if (staff.role !== "owner") return { error: "Only the owner can mark refunds." };
    return recordRefund(orderId, String(form.get("reference") ?? ""));
  }

  if (error) return { error: `Could not update the order: ${(error as { message: string }).message}` };
  if (!changed) {
    revalidatePath(`/admin/orders/${orderId}`);
    return { error: "This order was changed by someone else just now. The page has been refreshed; check it and try again." };
  }
  revalidatePath(`/admin/orders/${orderId}`);
  // Packing books the parcel with Shiprocket, when it is set up.
  if (to === "packed" && (await shiprocketConfig())) {
    const booked = await bookShipments(orderId);
    revalidatePath(`/admin/orders/${orderId}`);
    return "ok" in booked ? { ok: `Marked packed. ${booked.ok}` } : { error: `Marked packed, but ${booked.error}` };
  }
  return { ok: `Marked ${to}.` };
}

/** Books (or finishes booking) a packed order with Shiprocket. */
export async function bookWithShiprocket(orderId: string): Promise<ActionState> {
  await requireAdmin();
  const booked = await bookShipments(orderId);
  revalidatePath(`/admin/orders/${orderId}`);
  return booked;
}

export async function clearAttention(orderId: string): Promise<ActionState> {
  await requireAdmin();
  const { error } = await db().from("orders").update({ attention: null }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Cleared." };
}

/** Courier details from the shipping form, checked. */
function readShipment(form: FormData):
  | { courier: string; tracking_number: string; tracking_url: string | null; expected_delivery: string | null }
  | ActionState {
  const courier = String(form.get("courier") ?? "").trim().slice(0, 60);
  const tracking = String(form.get("tracking") ?? "").replace(/\s+/g, "").slice(0, 80);
  const url = String(form.get("tracking_url") ?? "").trim().slice(0, 500);
  const expected = String(form.get("expected_delivery") ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (!courier) fieldErrors.courier = "Required";
  if (!tracking) fieldErrors.tracking = "Required";
  if (url && !/^https:\/\/[^\s]+\.[^\s]+$/.test(url)) fieldErrors.tracking_url = "Paste the full link starting with https://";
  if (expected && !/^\d{4}-\d{2}-\d{2}$/.test(expected)) fieldErrors.expected_delivery = "Pick a date";
  if (Object.keys(fieldErrors).length) return { error: "Check the shipping details.", fieldErrors };
  return { courier, tracking_number: tracking, tracking_url: url || null, expected_delivery: expected || null };
}

/** Fixes courier details on an order that has already shipped. */
export async function updateShipment(orderId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const shipment = readShipment(form);
  if ("error" in shipment) return shipment;
  const { data, error } = await db()
    .from("orders")
    .update(shipment)
    .eq("id", orderId)
    .in("status", ["shipped", "delivered"])
    .select("id");
  if (error) return { error: `Could not save: ${error.message}` };
  if (!data?.length) return { error: "Only shipped orders have courier details." };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Shipping details saved." };
}

/** Courier and tracking for the second parcel of a two-address order. */
export async function updateParcel2(orderId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const shipment = readShipment(form);
  if (!("courier" in shipment)) return shipment;
  const { data, error } = await db()
    .from("orders")
    .update({
      parcel2_courier: shipment.courier,
      parcel2_tracking_number: shipment.tracking_number,
      parcel2_tracking_url: shipment.tracking_url,
    })
    .eq("id", orderId)
    .not("ship2_name", "is", null)
    .in("status", ["paid", "packed", "shipped", "delivered"])
    .select("id");
  if (error) return { error: `Could not save: ${error.message}` };
  if (!data?.length) return { error: "This order has no second parcel to ship." };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Parcel 2 details saved." };
}

/** Adds a note the shopper sees on the tracking page, like "Out for delivery". */
export async function addOrderUpdate(orderId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const message = String(form.get("message") ?? "").trim().slice(0, 300);
  const location = String(form.get("location") ?? "").trim().slice(0, 80);
  if (!message) return { error: "Write the update first.", fieldErrors: { message: "Required" } };
  const { data: order } = await db().from("orders").select("status").eq("id", orderId).maybeSingle();
  if (!order || !["paid", "packed", "shipped", "delivered"].includes(order.status)) {
    return { error: "Updates can only be added to paid orders." };
  }
  const { error } = await db().from("order_updates").insert({ order_id: orderId, message, location, created_by: staff.id });
  if (error) return { error: `Could not add the update: ${error.message}` };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Update posted. The customer sees it on the tracking page." };
}

export async function deleteOrderUpdate(updateId: string, orderId: string): Promise<ActionState> {
  await requireAdmin();
  const { error } = await db().from("order_updates").delete().eq("id", updateId).eq("order_id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Removed." };
}

/**
 * Records a refund made in the Razorpay dashboard. The refund ID is checked with Razorpay
 * (it must belong to this order's payment and not have failed), then the order and payment
 * change together in one database step. Nothing is sent to Razorpay; no money moves here.
 */
async function recordRefund(orderId: string, rawReference: string): Promise<ActionState> {
  const reference = rawReference.trim().slice(0, 80);
  if (!/^rfnd_[A-Za-z0-9]+$/.test(reference)) {
    return { error: "Enter the Razorpay refund ID (it starts with rfnd_).", fieldErrors: { reference: "Starts with rfnd_" } };
  }
  const { data: payment } = await db()
    .from("payments")
    .select("gateway_payment_id")
    .eq("order_id", orderId)
    .in("status", ["captured", "partially_refunded"])
    .maybeSingle();
  if (!payment?.gateway_payment_id) return { error: "This order has no captured payment to refund." };

  let refundedTotal: number;
  try {
    const refund = await fetchRefund(reference);
    if (refund.payment_id !== payment.gateway_payment_id) {
      return { error: "That refund belongs to a different payment. Check the refund ID.", fieldErrors: { reference: "Wrong payment" } };
    }
    if (refund.status === "failed") return { error: "Razorpay says this refund failed. Refund again before recording it." };
    refundedTotal = (await fetchPayment(payment.gateway_payment_id)).amount_refunded ?? refund.amount;
  } catch (e) {
    console.error("Refund check failed", e instanceof Error ? e.message : e);
    return { error: "Razorpay couldn't confirm this refund ID. Check it and try again." };
  }

  const { data: result, error } = await db().rpc("record_refund", {
    p_order_id: orderId,
    p_reference: reference,
    p_refunded_total: refundedTotal,
  });
  if (error) return { error: `Could not record the refund: ${error.message}` };
  revalidatePath(`/admin/orders/${orderId}`);
  switch (result) {
    case "refunded":
      return { ok: "Refund recorded. The order is marked refunded." };
    case "partial":
      return { ok: `Partial refund recorded (₹${Math.round(refundedTotal / 100)}). The order keeps its status.` };
    case "wrong_status":
      return { error: "This order can't be refunded in its current state. The page has been refreshed." };
    case "no_payment":
      return { error: "This order has no single captured payment to mark refunded. Check it in Razorpay." };
    default:
      return { error: "The refund amount from Razorpay doesn't fit this payment. Check it in Razorpay." };
  }
}

/** Keeps an order that was paid late, once its sizes are back in stock. */
export async function keepReviewedOrder(orderId: string): Promise<ActionState> {
  await requireAdmin();
  const { data: result, error } = await db().rpc("resolve_payment_review", { p_order_id: orderId });
  if (error) return { error: `Could not update the order: ${error.message}` };
  revalidatePath(`/admin/orders/${orderId}`);
  if (result === "paid") {
    updateTag(CATALOGUE_TAG);
    return { ok: "Stock taken. The order is now paid and ready to pack." };
  }
  if (result === "out_of_stock") return { error: "A size in this order is still out of stock. Add stock in Designs first, or refund it." };
  return { error: "This order is no longer waiting for a decision. The page has been refreshed." };
}
