import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Markdown } from "@/components/markdown";
import { getSitePage } from "@/lib/content";
import { policyBySlug, type PolicySlug } from "@/lib/policies";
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

/**
 * A policy page whose text is written in Admin → Content. Until something is saved
 * there, the placeholder version (`fallback`) is shown.
 */
export async function EditablePolicy({ slug, fallback }: { slug: PolicySlug; fallback: ReactNode }) {
  const policy = policyBySlug(slug)!;
  const page = await getSitePage(slug);
  if (!page?.body.trim()) return fallback;
  const title = page.title || policy.title;
  const [first, ...rest] = title.split(" ");
  const updated = new Date(page.updated_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  return (
    <ContentPage
      eyebrow={`Policy · ${policy.name}`}
      title={
        rest.length ? (
          <>
            {first} <em>{rest.join(" ")}</em>
          </>
        ) : (
          title
        )
      }
      intro={page.intro || undefined}
    >
      <div>
        <Markdown>{page.body}</Markdown>
        <p className="mt-10 font-mono text-xs text-muted uppercase">Last updated {updated}</p>
      </div>
    </ContentPage>
  );
}

export async function policyMetadata(slug: PolicySlug): Promise<Metadata> {
  const policy = policyBySlug(slug)!;
  const page = await getSitePage(slug);
  return {
    title: page?.title || policy.title,
    description: page?.meta_description || page?.intro || policy.intro,
    alternates: { canonical: `/policies/${slug}` },
  };
}
