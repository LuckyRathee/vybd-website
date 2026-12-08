import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { getSiteSettings } from "@/lib/catalogue";
import { razorpayKeys } from "@/lib/razorpay";
import { hasDatabase } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const { shipping } = await getSiteSettings();
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:px-6 md:pt-14">
      <h1 className="mix font-display text-[clamp(3.25rem,15vw,6.5rem)] leading-[0.88] uppercase">
        Check<em>out</em>
      </h1>
      <p className="mt-3 font-mono text-xs text-muted uppercase">Guest checkout · no account needed</p>
      <CheckoutForm shipping={shipping} paymentsReady={hasDatabase() && razorpayKeys().ready} />
    </div>
  );
}
