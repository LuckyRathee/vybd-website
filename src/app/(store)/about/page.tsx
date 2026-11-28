import type { Metadata } from "next";
import { ContentPage, Section } from "@/components/content-page";
import { Pending } from "@/components/pending";
import { SpecTiles } from "@/components/spec-tiles";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "About VYBD",
  description: "VYBD makes heavyweight 350 GSM hoodies with large illustrated artwork.",
};

export default function AboutPage() {
  return (
    <ContentPage
      eyebrow="About"
      title={
        <>
          About <em>VYBD</em>
        </>
      }
      intro="Heavyweight hoodies with large illustrated artwork, cut relaxed and oversized."
    >
      <Section n="01" title="The story">
        <Pending q="Q21">The brand story goes here: who VYBD is, why it started, and how the garments are made.</Pending>
      </Section>

      <Section n="02" title="What every hoodie gets">
        <SpecTiles />
      </Section>

      <Section n="03" title="Drop 01">
        <p>The first drop is out now, in zip and pullover styles.</p>
        <ButtonLink href="/shop">Shop the drop →</ButtonLink>
      </Section>
    </ContentPage>
  );
}
