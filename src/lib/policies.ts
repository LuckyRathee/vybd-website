/** Policy pages whose text is written in Admin → Content. Slugs are site_pages keys and /policies/<slug> paths. */
export const POLICIES = [
  { slug: "shipping", name: "Shipping", title: "Shipping policy", intro: "Where we deliver, how long it takes and what it costs." },
  { slug: "returns", name: "Returns", title: "Return policy", intro: "How to return a hoodie." },
  { slug: "exchanges", name: "Exchanges", title: "Exchange policy", intro: "How to swap a hoodie for another size." },
  { slug: "refunds", name: "Refunds", title: "Refund policy", intro: "When you get your money back, and how." },
  { slug: "terms", name: "Terms", title: "Terms and conditions", intro: "The terms for buying from VYBD." },
] as const;

export type PolicySlug = (typeof POLICIES)[number]["slug"];

export const policyBySlug = (slug: string) => POLICIES.find((p) => p.slug === slug);

/** Pages an admin may edit: About plus every policy. */
export const EDITABLE_PAGES = ["about", ...POLICIES.map((p) => p.slug)] as const;
