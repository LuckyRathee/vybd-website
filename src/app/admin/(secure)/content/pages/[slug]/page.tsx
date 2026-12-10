import Link from "next/link";
import { notFound } from "next/navigation";
import { SitePageEditor } from "@/components/admin/content-editor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { policyBySlug } from "@/lib/policies";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminPolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { slug } = await params;
  const policy = policyBySlug(slug);
  if (!policy) notFound();
  const { data } = await db().from("site_pages").select("title, intro, body, meta_description").eq("slug", slug).maybeSingle();
  const page = data ?? { title: policy.title, intro: policy.intro, body: "", meta_description: "" };
  return (
    <div className="space-y-6">
      <Link href="/admin/content" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
        ← Content
      </Link>
      <PageHeader title={policy.title} sub={`/policies/${slug}`} />
      <p className="max-w-2xl text-sm">
        Until you save some text here, the shop shows a placeholder for this page. Use ## for each section heading, for
        example <span className="font-mono">## Delivery times</span>.
      </p>
      <div className="max-w-3xl">
        <SitePageEditor slug={slug} heading="Policy text" viewHref={`/policies/${slug}`} page={page} bodyPlaceholder={"## First section\n\nYour policy text…"} />
      </div>
    </div>
  );
}
