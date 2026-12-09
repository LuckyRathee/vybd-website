import type { Metadata } from "next";
import { ContentPage, Section } from "@/components/content-page";
import { TrackForm } from "@/components/track-form";

export const metadata: Metadata = {
  title: "Track my order",
  robots: { index: false },
};

const steps = ["Placed", "Packed", "Shipped", "Delivered"];

export default function TrackPage() {
  return (
    <ContentPage
      eyebrow="Help · Orders"
      title={
        <>
          Track <em>it</em>
        </>
      }
      intro="Enter your order number and the mobile number you used at checkout."
    >
      <TrackForm />
      <Section title="What the steps mean">
        <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s} className="rounded-2xl border-[3px] border-ink bg-white p-3 shadow-hard-sm">
              <p className="font-mono text-xs font-bold text-red">0{i + 1}</p>
              <p className="font-display text-xl break-words uppercase sm:text-2xl">{s}</p>
            </li>
          ))}
        </ol>
      </Section>
    </ContentPage>
  );
}
