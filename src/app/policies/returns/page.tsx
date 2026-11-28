import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";

export const metadata: Metadata = { title: "Return policy" };

export default function ReturnPolicyPage() {
  return (
    <PolicyPage
      name="Returns"
      title={<>Return <em>policy</em></>}
      intro="How to return or exchange a hoodie."
      sections={[
        { title: "Return window", pending: { q: "Q16", text: "Whether returns are accepted, and within how many days of delivery." } },
        { title: "Condition", pending: { q: "Q16", text: "What condition a returned hoodie must be in (for example unworn, unwashed, tags on, connector included)." } },
        { title: "Size exchanges", pending: { q: "Q16", text: "Whether a size exchange is offered, how many times, and within how many days." } },
        { title: "Return shipping", pending: { q: "Q16", text: "Who pays for return shipping." } },
        { title: "Wrong or damaged items", pending: { q: "Q16", text: "What to do if the wrong or a damaged item arrives, and what proof is needed." } },
        { title: "How to start a return", pending: { q: "Q19", text: "The support email or WhatsApp number to contact." } },
      ]}
    />
  );
}
