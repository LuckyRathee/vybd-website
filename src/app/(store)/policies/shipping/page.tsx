import { EditablePolicy, PolicyPage, policyMetadata } from "@/components/policy-page";

export const generateMetadata = () => policyMetadata("shipping");

export default function ShippingPolicyPage() {
  return (
    <EditablePolicy
      slug="shipping"
      fallback={
        <PolicyPage
          name="Shipping"
          title={<>Shipping <em>policy</em></>}
          intro="Where we deliver, how long it takes and what it costs."
          sections={[
            { title: "Where we deliver", body: <p>We deliver within India.</p>, pending: { q: "Q15", text: "Any PIN codes we cannot reach." } },
            { title: "Dispatch time", pending: { q: "Q15", text: "Working days from payment to handover to the courier." } },
            { title: "Delivery time", pending: { q: "Q15", text: "Estimated days after dispatch, and the courier partner." } },
            { title: "Shipping charge", pending: { q: "Q15", text: "The shipping fee and any free-shipping threshold." } },
            {
              title: "Tracking",
              body: <p>Once your order ships, you get the courier name and tracking number by email, and you can check it on the Track my order page.</p>,
            },
            { title: "Failed delivery", pending: { q: "Q15", text: "What happens if a delivery attempt fails or the address is wrong." } },
          ]}
        />
      }
    />
  );
}
