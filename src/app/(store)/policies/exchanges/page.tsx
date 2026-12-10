import {
  EditablePolicy,
  PolicyPage,
  policyMetadata,
} from "@/components/policy-page";

export const generateMetadata = () => policyMetadata("exchanges");

export default function ExchangePolicyPage() {
  return (
    <EditablePolicy
      slug="exchanges"
      fallback={
        <PolicyPage
          name="Exchanges"
          title={
            <>
              Exchange <em>policy</em>
            </>
          }
          intro="How to swap a hoodie for another size."
          sections={[
            {
              title: "Exchange window",
              pending: {
                q: "Q16",
                text: "Whether size exchanges are offered, and within how many days of delivery.",
              },
            },
            {
              title: "Condition",
              pending: {
                q: "Q16",
                text: "What condition the hoodie must be in to be exchanged.",
              },
            },
            {
              title: "Shipping for exchanges",
              pending: {
                q: "Q16",
                text: "Who pays to send the hoodie back and the new size out.",
              },
            },
            {
              title: "How to request an exchange",
              pending: {
                q: "Q19",
                text: "The support email or WhatsApp number to contact.",
              },
            },
          ]}
        />
      }
    />
  );
}
