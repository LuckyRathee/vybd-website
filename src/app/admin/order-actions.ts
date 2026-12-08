"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { db } from "@/lib/supabase/admin";

/* Order handling from the admin (docs/08). Every action re-checks the staff login. */

const NEXT: Record<string, string[]> = {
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

  if (to === "packed") {
    ({ error } = await db().from("orders").update({ status: "packed", packed_at: now }).eq("id", orderId).eq("status", order.status));
  } else if (to === "shipped") {
    const courier = String(form.get("courier") ?? "").trim().slice(0, 60);
    const tracking = String(form.get("tracking") ?? "").trim().slice(0, 80);
    if (!courier || !tracking) return { error: "Enter the courier and tracking number.", fieldErrors: { courier: courier ? "" : "Required", tracking: tracking ? "" : "Required" } };
    ({ error } = await db()
      .from("orders")
      .update({ status: "shipped", shipped_at: now, courier, tracking_number: tracking })
      .eq("id", orderId)
      .eq("status", order.status));
  } else if (to === "delivered") {
    ({ error } = await db().from("orders").update({ status: "delivered", delivered_at: now }).eq("id", orderId).eq("status", order.status));
  } else if (to === "cancelled") {
    const { data: ok, error: e } = await db().rpc("cancel_order", { p_order_id: orderId, p_admin: staff.id });
    error = e ?? (ok ? null : { message: "Order could not be cancelled." });
    if (!error) updateTag(CATALOGUE_TAG);
  } else if (to === "refunded") {
    if (staff.role !== "owner") return { error: "Only the owner can mark refunds." };
    const reference = String(form.get("reference") ?? "").trim().slice(0, 80);
    if (!reference) return { error: "Enter the Razorpay refund ID.", fieldErrors: { reference: "Required" } };
    ({ error } = await db().from("orders").update({ status: "refunded", refunded_at: now }).eq("id", orderId).eq("status", order.status));
    if (!error) {
      await db().from("payments").update({ status: "refunded", refund_reference: reference }).eq("order_id", orderId).eq("status", "captured");
    }
  }

  if (error) return { error: `Could not update the order: ${error.message}` };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: `Marked ${to}.` };
}

export async function clearAttention(orderId: string): Promise<ActionState> {
  await requireAdmin();
  const { error } = await db().from("orders").update({ attention: null }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Cleared." };
}
