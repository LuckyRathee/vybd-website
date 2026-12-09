"use server";

import { redirect } from "next/navigation";
import { normalisePhone, validateCheckout, type CheckoutDetails, type FieldErrors } from "@/lib/address";
import { currentCustomer, getProfile } from "@/lib/customer";
import { db } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/session";

export async function signOutCustomer() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
}

export type Prefill = { email: string; details: Partial<CheckoutDetails> | null };

/** For checkout: who is signed in, and the details from their latest order. */
export async function checkoutPrefill(): Promise<Prefill | null> {
  const customer = await currentCustomer();
  if (!customer) return null;
  const profile = await getProfile(customer.id);
  if (profile) return { email: customer.email, details: profile };
  const { data } = await db()
    .from("orders")
    .select("customer_name, phone, ship_line1, ship_line2, ship_city, ship_state, ship_pincode")
    .eq("email", customer.email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return {
    email: customer.email,
    details: data
      ? {
          name: data.customer_name,
          phone: data.phone,
          line1: data.ship_line1,
          line2: data.ship_line2,
          city: data.ship_city,
          state: data.ship_state,
          pincode: data.ship_pincode,
        }
      : null,
  };
}

export type ProfileState = { error?: string; fieldErrors?: FieldErrors };

/** Saves name, mobile and delivery address on the account, then carries on. */
export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const customer = await currentCustomer();
  if (!customer) redirect("/sign-in?next=/account/details");
  const get = (k: string, max = 160) => String(form.get(k) ?? "").trim().slice(0, max);
  const details: CheckoutDetails = {
    name: get("name", 80),
    phone: get("phone", 20),
    email: customer.email,
    line1: get("line1"),
    line2: get("line2"),
    city: get("city", 60),
    state: get("state", 60),
    pincode: get("pincode", 6),
  };
  const fieldErrors = validateCheckout(details);
  if (Object.keys(fieldErrors).length > 0) return { error: "Check the highlighted details.", fieldErrors };

  const { error } = await db()
    .from("customer_profiles")
    .upsert(
      {
        user_id: customer.id,
        name: details.name,
        phone: normalisePhone(details.phone),
        line1: details.line1,
        line2: details.line2,
        city: details.city,
        state: details.state,
        pincode: details.pincode,
      },
      { onConflict: "user_id" },
    );
  if (error) {
    console.error("saveProfile failed", error.message);
    return { error: "Could not save your details. Try again in a moment." };
  }
  const next = get("next", 200);
  redirect(/^\/(?!\/)[\w\-/?=&.]*$/.test(next) && !next.startsWith("/account/details") ? next : "/account");
}
