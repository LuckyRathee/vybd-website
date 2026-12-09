import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { sessionClient } from "@/lib/supabase/session";
import { db } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";

export type Customer = { id: string; email: string };

/**
 * The signed-in shopper, if any (optional accounts, docs/12 D23). Sign-in is
 * by a one-time code sent to the email, so the email is proven to be theirs;
 * their orders are found by that email, guest orders included.
 */
export const currentCustomer = cache(async function currentCustomer(): Promise<Customer | null> {
  // Who is signed in is decided per request, never while prerendering.
  await connection();
  const { url, publishableKey } = supabaseEnv();
  if (!url || !publishableKey) return null;
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  return { id: data.user.id, email: data.user.email.toLowerCase() };
});

/** Name, mobile and delivery address saved on the account. */
export type Profile = {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await db()
    .from("customer_profiles")
    .select("name, phone, line1, line2, city, state, pincode")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error("getProfile failed", error.message);
    return null;
  }
  return data;
}

/** Name and mobile typed on the Create account form, kept until the details page is saved. */
export async function signupHints(): Promise<{ name: string; phone: string }> {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
  return {
    name: typeof meta.full_name === "string" ? meta.full_name : "",
    phone: typeof meta.phone === "string" ? meta.phone : "",
  };
}
