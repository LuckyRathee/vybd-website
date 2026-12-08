import { revalidateTag } from "next/cache";
import { createHash } from "node:crypto";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { webhookSignatureValid } from "@/lib/razorpay";
import { db } from "@/lib/supabase/admin";

/**
 * Razorpay webhook (docs/07, step 7): the source of truth for payments.
 * Verified with RAZORPAY_WEBHOOK_SECRET against the raw body, stored once per
 * event id, and safe to receive twice.
 */
export async function POST(req: Request) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return new Response("Webhook secret not set", { status: 503 });

  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!webhookSignatureValid(raw, signature)) return new Response("Invalid signature", { status: 400 });

  let body: {
    event?: string;
    payload?: { payment?: { entity?: { id: string; order_id: string; amount: number; method: string | null; status: string } } };
  };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }
  const type = body.event ?? "unknown";
  const eventId = req.headers.get("x-razorpay-event-id") || `sha256:${createHash("sha256").update(raw).digest("hex")}`;

  const { error: insertError } = await db()
    .from("webhook_events")
    .insert({ gateway_event_id: eventId, type, payload: body });
  if (insertError) {
    if (insertError.code !== "23505") return new Response("Could not store event", { status: 500 });
    const { data: seen } = await db().from("webhook_events").select("processed_at").eq("gateway_event_id", eventId).maybeSingle();
    if (seen?.processed_at) return Response.json({ ok: true, duplicate: true });
  }

  const payment = body.payload?.payment?.entity;
  if ((type === "payment.captured" || type === "order.paid") && payment?.order_id && payment.status === "captured") {
    const { data: result, error } = await db().rpc("mark_order_paid", {
      p_gateway_order_id: payment.order_id,
      p_payment_id: payment.id,
      p_amount: payment.amount,
      p_method: payment.method,
      p_event: body,
    });
    if (error) return new Response("Could not record payment", { status: 500 });
    if (result !== "already_paid") revalidateTag(CATALOGUE_TAG, "max");
  }

  await db().from("webhook_events").update({ processed_at: new Date().toISOString() }).eq("gateway_event_id", eventId);
  return Response.json({ ok: true });
}
