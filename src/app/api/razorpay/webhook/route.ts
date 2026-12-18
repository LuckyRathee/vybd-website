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
    if (result === "not_found") {
      // No checkout matches this payment yet. Leave it unprocessed and ask Razorpay to retry
      // for up to an hour, so a notice that arrives early is not lost. After that, keep it
      // (unprocessed, so it can be found) and stop the retries.
      const { data: ev } = await db().from("webhook_events").select("received_at").eq("gateway_event_id", eventId).maybeSingle();
      const age = ev ? Date.now() - Date.parse(ev.received_at) : 0;
      console.error("webhook: no checkout for", payment.order_id, payment.id);
      if (age < 60 * 60 * 1000) return new Response("Payment not matched yet", { status: 503 });
      return Response.json({ ok: true, unmatched: true });
    }
    if (result === "amount_mismatch") console.error("webhook: amount mismatch for", payment.order_id, payment.id);
    if (result !== "already_paid") revalidateTag(CATALOGUE_TAG, "max");
  }

  const { error: doneError } = await db()
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("gateway_event_id", eventId);
  // Retried safely: recording the same payment twice changes nothing.
  if (doneError) return new Response("Could not finish event", { status: 500 });
  return Response.json({ ok: true });
}
