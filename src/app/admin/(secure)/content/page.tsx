import Link from "next/link";
import { AboutEditor, NewPostForm } from "@/components/admin/content-editor";
import { Notice, PageHeader, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { postDate } from "@/lib/content";
import { POLICIES } from "@/lib/policies";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

const ABOUT_DEFAULT = {
  title: "About VYBD",
  intro: "Heavyweight hoodies with large illustrated artwork, cut relaxed and oversized.",
  body: "",
  meta_description: "VYBD makes heavyweight 350 GSM hoodies with large illustrated artwork.",
};

export default async function AdminContentPage() {
  await requireAdmin();
  const [about, posts, policies] = await Promise.all([
    db().from("site_pages").select("title, intro, body, meta_description").eq("slug", "about").maybeSingle(),
    db().from("posts").select("id, title, slug, status, published_at, updated_at").order("updated_at", { ascending: false }),
    db().from("site_pages").select("slug, body").in("slug", POLICIES.map((p) => p.slug)),
  ]);
  const missing = !!posts.error;

  return (
    <div className="space-y-6">
      <PageHeader title={<>Con<em>tent</em></>} sub="About page, policies and blog, written here and shown on the shop" />
      {missing && <Notice tone="error">Run the content migration in Supabase first (20261213000100_content.sql).</Notice>}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <AboutEditor page={about.data ?? ABOUT_DEFAULT} />
          <Panel title="Policies">
            <ul className="divide-y-2 divide-ink/10">
              {POLICIES.map((p) => {
                const saved = policies.data?.find((r) => r.slug === p.slug && r.body.trim());
                return (
                  <li key={p.slug} className="flex items-center justify-between gap-3 py-3">
                    <Link href={`/admin/content/pages/${p.slug}`} className="font-bold hover:text-red">
                      {p.title}
                    </Link>
                    <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${saved ? "bg-green-200" : "bg-yellow-200"}`}>
                      {saved ? "Written" : "Placeholder"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
        <Panel title={`Blog posts (${posts.data?.length ?? 0})`}>
          <NewPostForm />
          <ul className="mt-4 divide-y-2 divide-ink/10">
            {(posts.data ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <Link href={`/admin/content/posts/${p.id}`} className="min-w-0 font-bold hover:text-red">
                  <span className="block truncate">{p.title}</span>
                  <span className="font-mono text-[11px] font-normal text-muted">/blog/{p.slug}</span>
                </Link>
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${p.status === "published" ? "bg-green-200" : "bg-ink/10"}`}
                >
                  {p.status === "published" && p.published_at ? postDate(p.published_at) : "Draft"}
                </span>
              </li>
            ))}
          </ul>
          {!missing && posts.data?.length === 0 && <p className="mt-3 text-sm text-muted">No posts yet.</p>}
        </Panel>
      </div>
    </div>
  );
}
