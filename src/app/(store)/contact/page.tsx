import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage, Section } from "@/components/content-page";
import { Pending } from "@/components/pending";
import { getSiteSettings, type SupportContact } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Contact and support",
  description: "Get help with a VYBD order: sizing, delivery, exchanges and payments.",
};

const faqs: { q: string; a: React.ReactNode }[] = [
  {
    q: "Which size should I pick?",
    a: (
      <>
        The cut is relaxed and oversized. See the <Link href="/size-guide" className="underline underline-offset-2">size guide</Link>.
      </>
    ),
  },
  {
    q: "Some designs come in two versions. What's the difference?",
    a: "Paired designs come in two versions whose artwork lines up when worn side by side. Pick either one, or add both; each is sold separately.",
  },
  { q: "How do I pay?", a: "Payments go through Razorpay: UPI, cards, netbanking and wallets." },
  { q: "How long does delivery take?", a: <Pending q="Q15" inline>delivery times to be confirmed</Pending> },
  { q: "Can I exchange for a different size?", a: <Pending q="Q16" inline>exchange rules to be confirmed</Pending> },
  { q: "Is the connector included?", a: <Pending q="Q10" inline>to be confirmed</Pending> },
];

/** Builds the three "Reach us" cards from the contact details saved in Admin → Settings. */
function contactCards(support: SupportContact) {
  const wa = support.whatsapp?.replace(/\D/g, "").slice(-10);
  return [
    {
      label: "Email",
      value: support.email ? (
        <a href={`mailto:${support.email}`} className="font-bold break-all underline underline-offset-2">
          {support.email}
        </a>
      ) : null,
    },
    {
      label: "WhatsApp",
      value: wa ? (
        <a href={`https://wa.me/91${wa}`} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
          +91 {wa.slice(0, 5)} {wa.slice(5)}
        </a>
      ) : null,
    },
    { label: "Hours", value: support.hours ? <span className="font-bold">{support.hours}</span> : null },
  ];
}

export default async function ContactPage() {
  const { support } = await getSiteSettings();
  return (
    <ContentPage
      eyebrow="Help · Support"
      title={
        <>
          Talk <em>to us</em>
        </>
      }
      intro="Questions about sizing, an order or a return? Reach us directly."
    >
      <Section n="01" title="Reach us">
        <ul className="grid gap-3 sm:grid-cols-3">
          {contactCards(support).map(({ label, value }) => (
            <li key={label} className="rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
              <p className="font-mono text-[0.6875rem] font-bold text-muted uppercase">{label}</p>
              <p className="mt-1">
                {value ?? (
                  <Pending q="Q19" inline>
                    to be added
                  </Pending>
                )}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          Already ordered?{" "}
          <Link href="/track" className="font-bold underline underline-offset-2">
            Track your order
          </Link>
          .
        </p>
      </Section>

      <Section n="02" title="Quick answers">
        <dl className="space-y-3">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
              <dt className="font-bold">{f.q}</dt>
              <dd className="mt-1 text-sm">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </ContentPage>
  );
}
