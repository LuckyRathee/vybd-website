import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";

/*
 * Pages and blog posts written in the admin. Cached like the catalogue and
 * refreshed the moment staff save (updateTag(CONTENT_TAG)).
 */

export const CONTENT_TAG = "content";

export type SitePage = {
  slug: string;
  title: string;
  intro: string;
  body: string;
  meta_description: string;
  updated_at: string;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover_url: string | null;
  cover_alt: string;
  meta_description: string;
  author_name: string;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
};

export const POST_COLUMNS =
  "id, slug, title, excerpt, body, cover_url, cover_alt, meta_description, author_name, status, published_at, updated_at";

export async function getSitePage(slug: string): Promise<SitePage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  if (!hasDatabase()) return null;
  const { data, error } = await db()
    .from("site_pages")
    .select("slug, title, intro, body, meta_description, updated_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return null; // before the content migration has run
  return data as SitePage | null;
}

/** Published posts, newest first. */
export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  if (!hasDatabase()) return [];
  const { data, error } = await db()
    .from("posts")
    .select(POST_COLUMNS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as Post[];
}

export async function getPost(slug: string): Promise<Post | null> {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

/** Reading time in minutes, at about 200 words a minute. */
export function readingMinutes(markdown: string): number {
  return Math.max(1, Math.round(markdown.split(/\s+/).filter(Boolean).length / 200));
}

export const postDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(
    new Date(iso),
  );
