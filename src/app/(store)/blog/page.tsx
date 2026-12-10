import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { getPosts, postDate, readingMinutes } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes from VYBD: hoodie care, fit, fabric, how the artwork is made, and what's dropping next.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <ContentPage eyebrow="Blog" title={<>The <em>journal</em></>} intro="Fit, fabric, artwork and what's dropping next.">
      {posts.length === 0 ? (
        <p>First posts coming soon.</p>
      ) : (
        <ul className="space-y-6">
          {posts.map((p) => (
            <li key={p.id}>
              <Link
                href={`/blog/${p.slug}`}
                className="group block overflow-hidden rounded-2xl border-[3px] border-ink bg-white shadow-hard transition-transform hover:-translate-y-0.5"
              >
                {p.cover_url && (
                  <Image
                    src={p.cover_url}
                    alt={p.cover_alt}
                    width={1600}
                    height={900}
                    sizes="(min-width: 768px) 720px, 100vw"
                    className="aspect-[16/9] w-full border-b-[3px] border-ink object-cover"
                  />
                )}
                <div className="p-5">
                  <p className="font-mono text-[11px] text-muted uppercase">
                    {postDate(p.published_at!)} · {readingMinutes(p.body)} min read
                  </p>
                  <h2 className="mt-1 font-display text-3xl leading-none uppercase group-hover:text-red">{p.title}</h2>
                  {p.excerpt && <p className="mt-2">{p.excerpt}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ContentPage>
  );
}
