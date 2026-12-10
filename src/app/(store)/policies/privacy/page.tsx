import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PolicyPage
      name="Privacy"
      title={
        <>
          Your <em>privacy</em>
        </>
      }
      intro="What we collect, why, and who we share it with."
      sections={[
        {
          title: "What we collect",
          body: (
            <p>
              Your name, mobile number, email, delivery address and order
              details.
            </p>
          ),
        },
        {
          title: "Why",
          body: <p>To deliver your order and to help you with it.</p>,
        },
        {
          title: "Payments",
          body: (
            <p>
              Payments are handled by Razorpay. We never see or store your card,
              UPI or bank details.
            </p>
          ),
        },
        {
          title: "Who we share it with",
          body: (
            <p>
              Only the services that complete your order: the courier, Razorpay,
              and the service that sends order emails.
            </p>
          ),
        },
        {
          title: "How long we keep it",
          pending: {
            q: "Q18",
            text: "How long order data is kept, and how to ask for it to be deleted.",
          },
        },
        {
          title: "Contact",
          pending: { q: "Q19", text: "Where to send privacy requests." },
        },
      ]}
    />
  );
}
