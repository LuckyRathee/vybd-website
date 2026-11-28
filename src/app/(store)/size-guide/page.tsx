import type { Metadata } from "next";
import { ContentPage, Section } from "@/components/content-page";
import { Scribble } from "@/components/funky";
import { Pending } from "@/components/pending";
import { SIZES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Size guide",
  description: "VYBD hoodie sizes S to XXL, with how to measure.",
};

const measures = [
  { name: "Chest", how: "Lay the hoodie flat and measure straight across, armpit to armpit." },
  { name: "Length", how: "From the highest point of the shoulder down to the bottom hem." },
  { name: "Shoulder", how: "Straight across the back, from one shoulder seam to the other." },
  { name: "Sleeve", how: "From the shoulder seam down to the end of the cuff." },
];

export default function SizeGuidePage() {
  return (
    <ContentPage
      eyebrow="Help · Sizing"
      title={
        <>
          Size <em>guide</em>
        </>
      }
      intro="Every VYBD hoodie is cut relaxed and oversized, sizes S to XXL."
    >
      <Section n="01" title="Measurements">
        <div className="overflow-x-auto rounded-2xl border-[3px] border-ink bg-white shadow-hard-sm">
          <table className="w-full min-w-[480px] text-left font-mono text-sm">
            <caption className="sr-only">Garment measurements by size, in centimetres</caption>
            <thead className="bg-ink text-paper">
              <tr>
                <th scope="col" className="px-4 py-3 uppercase">Size</th>
                {measures.map((m) => (
                  <th key={m.name} scope="col" className="px-4 py-3 uppercase">
                    {m.name} (cm)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SIZES.map((s) => (
                <tr key={s} className="border-t-[2px] border-ink/15">
                  <th scope="row" className="px-4 py-3 font-display text-xl font-normal">
                    {s}
                  </th>
                  {measures.map((m) => (
                    <td key={m.name} className="px-4 py-3 text-muted">
                      —
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pending q="Q14">Measurements for each size come from the manufacturer and are added here once supplied.</Pending>
      </Section>

      <Section n="02" title="How to measure">
        <p>Measure a hoodie that fits you well, laid flat on a table, and compare it with the chart.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {measures.map((m) => (
            <li key={m.name} className="rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
              <p className="font-display text-2xl uppercase">{m.name}</p>
              <p className="mt-1 text-sm">{m.how}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section n="03" title="The fit">
        <div className="flex flex-wrap items-center gap-4">
          <p className="max-w-md">
            The cut is relaxed and oversized on purpose. Compare the chart with a hoodie you already own to find your size.
          </p>
          <Scribble rotate={-6} tone="violet" className="text-lg">
            roomy by design
          </Scribble>
        </div>
      </Section>
    </ContentPage>
  );
}
