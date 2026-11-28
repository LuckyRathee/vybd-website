import type { ReactNode } from "react";
import { ContentPage, Section } from "@/components/content-page";
import { Pending } from "@/components/pending";

export type PolicySection = {
  title: string;
  /** Decided text, if any. */
  body?: ReactNode;
  /** What still has to be decided, with its docs/12 question. */
  pending?: { q: string; text: string };
};

/** Frame for the policy pages; every undecided term shows as a Pending marker. */
export function PolicyPage({
  name,
  title,
  intro,
  sections,
}: {
  name: string;
  title: ReactNode;
  intro: string;
  sections: PolicySection[];
}) {
  return (
    <ContentPage eyebrow={`Policy · ${name}`} title={title} intro={intro}>
      {sections.map((s, i) => (
        <Section key={s.title} n={String(i + 1).padStart(2, "0")} title={s.title}>
          {s.body}
          {s.pending && <Pending q={s.pending.q}>{s.pending.text}</Pending>}
        </Section>
      ))}
    </ContentPage>
  );
}
