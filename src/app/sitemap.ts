import type { MetadataRoute } from "next";
import { getDesigns } from "@/lib/catalogue";
import { getPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

/** Every public page, for search engines. Products and posts come from the database. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [designs, posts] = await Promise.all([getDesigns(), getPosts()]);
  const fixed: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = [
    { path: "/", priority: 1, changeFrequency: "daily" },
    { path: "/shop", priority: 0.9, changeFrequency: "daily" },
    { path: "/shop/zipper", priority: 0.8, changeFrequency: "weekly" },
    { path: "/shop/pullover", priority: 0.8, changeFrequency: "weekly" },
    { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/size-guide", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
    { path: "/track", priority: 0.4, changeFrequency: "monthly" },
    ...["shipping", "returns", "exchanges", "refunds", "terms", "privacy"].map((p) => ({
      path: `/policies/${p}`,
      priority: 0.3,
      changeFrequency: "monthly" as const,
    })),
  ];
  return [
    ...fixed.map((f) => ({ url: `${SITE_URL}${f.path}`, priority: f.priority, changeFrequency: f.changeFrequency })),
    ...designs.map((d) => ({ url: `${SITE_URL}/product/${d.slug}`, priority: 0.9, changeFrequency: "weekly" as const })),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updated_at, priority: 0.7, changeFrequency: "monthly" as const })),
  ];
}
