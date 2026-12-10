import { EditablePolicy, PolicyPage, policyMetadata } from "@/components/policy-page";

export const generateMetadata = () => policyMetadata("terms");

export default function TermsPage() {
  return (
    <EditablePolicy
      slug="terms"
      fallback={
        <PolicyPage
          name="Terms"
          title={<>The <em>terms</em></>}
          intro="The terms for buying from VYBD."
          sections={[
            { title: "Who we are", pending: { q: "Q18", text: "Registered business name, address and GST number if registered." } },
            { title: "Prices", body: <p>Prices are in Indian rupees and include GST.</p> },
            { title: "Product colours", body: <p>Colours can look slightly different on screen than on the garment.</p> },
            { title: "Orders", body: <p>An order is accepted once payment is confirmed. If an item turns out to be unavailable, we cancel it and refund you in full.</p> },
            { title: "Coupons", pending: { q: "Q18", text: "Rules for discount codes." } },
            { title: "Governing law", pending: { q: "Q18", text: "Governing law and jurisdiction." } },
          ]}
        />
      }
    />
  );
}
