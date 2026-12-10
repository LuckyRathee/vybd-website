import type { Metadata } from "next";
import { ContentPage, Section } from "@/components/content-page";
import { Markdown } from "@/components/markdown";
import { Pending } from "@/components/pending";
import { SpecTiles } from "@/components/spec-tiles";
import { ButtonLink } from "@/components/ui";
import { getSitePage } from "@/lib/content";

const FALLBACK = {
  title: "About VYBD",
  intro: "Heavyweight hoodies with large illustrated artwork, cut relaxed and oversized.",
  description: "VYBD makes heavyweight 350 GSM hoodies with large illustrated artwork.",
};

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePage("about");
  return {
    title: page?.title || FALLBACK.title,
    description: page?.meta_description || page?.intro || FALLBACK.description,
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const page = await getSitePage("about");
  const title = page?.title || FALLBACK.title;
  const [first, ...rest] = title.split(" ");

  return (
    <ContentPage
      eyebrow="About"
      title={
        rest.length ? (
          <>
            {first} <em>{rest.join(" ")}</em>
          </>
        ) : (
          title
        )
      }
      intro={page?.intro || FALLBACK.intro}
    >
      <Section n="01" title="The story">
        {page?.body.trim() ? (
          <Markdown>{page.body}</Markdown>
        ) : (
          <Pending q="Q21">The brand story goes here: who VYBD is, why it started, and how the garments are made.</Pending>
        )}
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
