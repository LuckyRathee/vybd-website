"use server";

import { redirect } from "next/navigation";
import type { CheckoutDetails } from "@/lib/address";
import { currentCustomer } from "@/lib/customer";
import { db } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/session";

export type SignInState = { step: "email" | "code"; email?: string; error?: string; sent?: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Step 1: email a one-time sign-in code. New emails get an account automatically. */
export async function sendCode(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  if (!EMAIL.test(email)) return { step: "email", error: "Enter a valid email address." };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    const wait = /rate|seconds|too many/i.test(error.message);
    console.error("sendCode failed", error.message);
    return {
      step: "email",
      email,
      error: wait ? "Too many codes asked for. Wait a minute, then try again." : "Could not send the code. Try again shortly.",
    };
  }
  return { step: "code", email, sent: true };
}

/** Step 2: check the code; a match signs the shopper in. */
export async function verifyCode(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const token = String(form.get("code") ?? "").replace(/\s/g, "");
  const next = String(form.get("next") ?? "");
  if (!EMAIL.test(email)) return { step: "email", error: "Enter your email again." };
  if (!/^\d{6,10}$/.test(token)) return { step: "code", email, error: "Enter the code from the email." };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, error: "That code is wrong or has expired. Check it, or ask for a new one." };
  redirect(next === "/checkout" ? "/checkout" : "/account");
}

export async function signOutCustomer() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/account");
}

export type Prefill = { email: string; details: Partial<CheckoutDetails> | null };

/** For checkout: who is signed in, and the details from their latest order. */
export async function checkoutPrefill(): Promise<Prefill | null> {
  const customer = await currentCustomer();
  if (!customer) return null;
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
