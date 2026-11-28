import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      name="Refunds"
      title={<>Refund <em>policy</em></>}
      intro="When you get your money back, and how."
      sections={[
        { title: "When a refund is given", pending: { q: "Q16", text: "For example: a return accepted, an order cancelled before dispatch, or an item unavailable." } },
        { title: "Refund method", body: <p>Refunds go back to the original payment method through Razorpay.</p> },
        { title: "Refund timeline", pending: { q: "Q17", text: "Days from approval to the refund being issued. Your bank's own processing time is added to this." } },
        { title: "Shipping fees", pending: { q: "Q17", text: "Whether the shipping fee is refunded." } },
        { title: "Cancelling an order", pending: { q: "Q17", text: "Until what point an order can be cancelled." } },
      ]}
    />
  );
}
