import Link from "next/link";
import { notFound } from "next/navigation";
import { PostEditor, type PostDraft } from "@/components/admin/content-editor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { POST_COLUMNS } from "@/lib/content";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db().from("posts").select(POST_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const post = data as PostDraft;
  return (
    <div className="space-y-6">
      <Link href="/admin/content" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
        ← Content
      </Link>
      <PageHeader title={post.title} sub={`/blog/${post.slug}`} />
      <PostEditor key={post.slug + post.status} post={post} />
    </div>
  );
}
