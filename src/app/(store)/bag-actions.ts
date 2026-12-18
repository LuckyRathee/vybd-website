"use server";

import type { BagLine } from "@/lib/bag";
import { currentCustomer } from "@/lib/customer";
import { cleanBag } from "@/lib/orders";
import { db } from "@/lib/supabase/admin";

/*
 * The signed-in shopper's bag, kept on their account so it follows them to
 * every browser. Guests keep the bag on their device only.
 */

export type AccountBag = { userId: string; lines: BagLine[]; failed?: boolean };

/** The saved bag of whoever is signed in, or null for guests. */
export async function loadAccountBag(): Promise<AccountBag | null> {
  const customer = await currentCustomer();
  if (!customer) return null;
  const { data, error } = await db().from("customer_bags").select("lines").eq("user_id", customer.id).maybeSingle();
  if (error) {
    console.error("loadAccountBag failed", error.message);
    // Not "empty": the caller must keep this device's bag and not save over the account's.
    return { userId: customer.id, lines: [], failed: true };
  }
  return { userId: customer.id, lines: cleanBag(data?.lines ?? []) };
}

/** Replaces the saved bag. Ignored unless the same shopper is still signed in. */
export async function saveAccountBag(userId: string, raw: unknown): Promise<boolean> {
  const customer = await currentCustomer();
  if (!customer || customer.id !== userId) return false;
  const { error } = await db()
    .from("customer_bags")
    .upsert({ user_id: customer.id, lines: cleanBag(raw) }, { onConflict: "user_id" });
  if (error) console.error("saveAccountBag failed", error.message);
  return !error;
}
