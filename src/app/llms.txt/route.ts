import { getDesigns } from "@/lib/catalogue";
import { getPosts } from "@/lib/content";
import { formatPrice } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

/*
 * llms.txt: a plain summary of the shop for AI assistants and answer engines
 * (https://llmstxt.org). Built from the live catalogue and published posts.
 */
export async function GET() {
  const [designs, posts] = await Promise.all([getDesigns(), getPosts()]);
  const lines = [
    "# VYBD",
    "",
    "> VYBD is an Indian streetwear label selling heavyweight 350 GSM hoodies with a relaxed oversized fit and large illustrated artwork. Prices are in Indian rupees and include GST. Ships across India.",
    "",
    "## Hoodies",
    ...designs.map((d) => `- [${d.name}](${SITE_URL}/product/${d.slug}): ${formatPrice(d.price)}, ${d.colours.map((c) => c.name).join("/")}, sizes ${d.sizes.join(", ")}`),
    "",
    "## Help",
    `- [Size guide](${SITE_URL}/size-guide)`,
    `- [Track an order](${SITE_URL}/track)`,
    `- [Shipping policy](${SITE_URL}/policies/shipping)`,
    `- [Returns](${SITE_URL}/policies/returns)`,
    `- [Contact](${SITE_URL}/contact)`,
    `- [About VYBD](${SITE_URL}/about)`,
    ...(posts.length ? ["", "## Blog", ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug})${p.excerpt ? `: ${p.excerpt}` : ""}`)] : []),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
