import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:px-6 md:pt-14">
      <h1 className="mix font-display text-[clamp(3.25rem,15vw,6.5rem)] leading-[0.88] uppercase">
        Check<em>out</em>
      </h1>
      <p className="mt-3 font-mono text-xs text-muted uppercase">Guest checkout · no account needed</p>
      <CheckoutForm />
    </div>
  );
}
