import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { ButtonLink, Chip } from "@/components/ui";
import { getPost, getPosts, postDate, readingMinutes } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  const posts = await getPosts();
  // The build needs at least one path; with no posts yet this renders not-found.
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "coming-soon" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const description = post.meta_description || post.excerpt || undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      authors: [post.author_name],
      images: post.cover_url ? [{ url: post.cover_url, alt: post.cover_alt }] : undefined,
    },
    twitter: { card: post.cover_url ? "summary_large_image" : "summary" },
  };
}

export default function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-3xl px-4 pt-14" aria-busy="true" />}>
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  // Structured data so search and AI engines read the article, its date and author.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.meta_description || post.excerpt,
    image: post.cover_url ? [post.cover_url] : undefined,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { "@type": post.author_name === "VYBD" ? "Organization" : "Person", name: post.author_name },
    publisher: { "@type": "Organization", name: "VYBD", logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 pt-8 pb-4 md:px-6 md:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/blog" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
        ← All posts
      </Link>
      <div className="mt-4">
        <Chip>Blog</Chip>
      </div>
      <h1 className="mt-4 font-display text-[clamp(2.5rem,9vw,4.5rem)] leading-[0.9] uppercase">{post.title}</h1>
      <p className="mt-3 font-mono text-xs text-muted uppercase">
        {post.author_name} · <time dateTime={post.published_at!}>{postDate(post.published_at!)}</time> · {readingMinutes(post.body)} min read
      </p>
      {post.excerpt && <p className="mt-4 text-[1.0625rem] leading-snug font-medium">{post.excerpt}</p>}
      {post.cover_url && (
        <Image
          src={post.cover_url}
          alt={post.cover_alt}
          width={1600}
          height={900}
          priority
          sizes="(min-width: 768px) 720px, 100vw"
          className="mt-6 aspect-[16/9] w-full rounded-2xl border-[3px] border-ink object-cover"
        />
      )}
      <div className="mt-8">
        <Markdown>{post.body}</Markdown>
      </div>
      <div className="mt-12 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard">
        <p className="font-display text-2xl uppercase">Heavyweight 350 GSM hoodies</p>
        <p className="mt-1 text-sm">Relaxed fit, large illustrated artwork.</p>
        <ButtonLink href="/shop" className="mt-4">
          Shop the drop →
        </ButtonLink>
      </div>
    </article>
  );
}
