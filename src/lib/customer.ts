import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { sessionClient } from "@/lib/supabase/session";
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
