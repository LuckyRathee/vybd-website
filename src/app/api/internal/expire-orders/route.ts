import { revalidateTag } from "next/cache";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { db } from "@/lib/supabase/admin";

/*
 * Frees stock held by checkouts that were never paid. Called every minute by a
 * timer on the server itself (deploy/vybd-expire-orders.timer); nginx refuses
 * this path from outside, so only the machine can reach it. Safe to run twice.
 */
export async function POST() {
  const { data, error } = await db().rpc("expire_orders");
  if (error) {
    console.error("expire_orders failed", error.message);
    return new Response("Could not expire orders", { status: 500 });
  }
  const expired = typeof data === "number" ? data : 0;
  // Sizes held by those checkouts show as available again on the shop.
  if (expired > 0) revalidateTag(CATALOGUE_TAG, "max");
  return Response.json({ expired });
}
