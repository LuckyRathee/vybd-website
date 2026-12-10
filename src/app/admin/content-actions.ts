"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { CONTENT_TAG } from "@/lib/content";
import { EDITABLE_PAGES } from "@/lib/policies";
import { db } from "@/lib/supabase/admin";

const BUCKET = "product-images";
const MAX_COVER_BYTES = 5 * 1024 * 1024;

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);

/** "Why 350 GSM matters!" → "why-350-gsm-matters" */
function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

const missingTables = (msg: string) =>
  /site_pages|posts/.test(msg) && /does not exist|schema cache/.test(msg)
    ? "Run the content migration in Supabase first (20261213000100_content.sql)."
    : null;

/* ------------------------------------------------------------------ */
/* Fixed pages (About)                                                  */
/* ------------------------------------------------------------------ */

export async function saveSitePage(slug: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  if (!(EDITABLE_PAGES as readonly string[]).includes(slug)) return { error: "Unknown page." };
  const title = text(form, "title", 80);
  const intro = text(form, "intro", 300);
  const body = String(form.get("body") ?? "").slice(0, 40000);
  const meta = text(form, "meta_description", 170);
  if (title.length < 2) return { error: "Check the highlighted fields.", fieldErrors: { title: "Enter a title." } };

  const { error } = await db()
    .from("site_pages")
    .upsert({ slug, title, intro, body, meta_description: meta, updated_by: staff.id });
  if (error) return { error: missingTables(error.message) ?? `Could not save: ${error.message}` };
  updateTag(CONTENT_TAG);
  return { ok: "Saved. The page is updated." };
}

/* ------------------------------------------------------------------ */
/* Blog posts                                                           */
/* ------------------------------------------------------------------ */

export async function createPost(_prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const title = text(form, "title", 120);
  if (title.length < 2) return { fieldErrors: { title: "Give the post a title." } };
  let slug = slugify(title) || "post";
  const { data: taken } = await db().from("posts").select("slug").like("slug", `${slug}%`);
  if (taken?.some((p) => p.slug === slug)) slug = `${slug}-${(taken?.length ?? 0) + 1}`;

  const { data, error } = await db()
    .from("posts")
    .insert({ title, slug, updated_by: staff.id })
    .select("id")
    .single();
  if (error || !data) return { error: missingTables(error?.message ?? "") ?? `Could not create the post: ${error?.message}` };
  redirect(`/admin/content/posts/${data.id}`);
}

export async function savePost(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const title = text(form, "title", 120);
  const slug = slugify(text(form, "slug", 80));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Enter a title.";
  if (!slug) fieldErrors.slug = "Use letters, numbers and dashes.";
  if (Object.keys(fieldErrors).length) return { error: "Check the highlighted fields.", fieldErrors };

  const { error } = await db()
    .from("posts")
    .update({
      title,
      slug,
      excerpt: text(form, "excerpt", 300),
      body: String(form.get("body") ?? "").slice(0, 60000),
      meta_description: text(form, "meta_description", 170),
      author_name: text(form, "author_name", 60) || "VYBD",
      cover_alt: text(form, "cover_alt", 200),
      updated_by: staff.id,
    })
    .eq("id", id);
  if (error) {
    if (error.code === "23505") return { error: "Another post uses this web address.", fieldErrors: { slug: "Already used." } };
    return { error: `Could not save: ${error.message}` };
  }
  updateTag(CONTENT_TAG);
  return { ok: "Saved." };
}

export async function setPostStatus(id: string, status: "draft" | "published"): Promise<ActionState> {
  await requireAdmin();
  const { data: post } = await db().from("posts").select("title, body, published_at").eq("id", id).maybeSingle();
  if (!post) return { error: "Post not found." };
  const MIN_BODY = 50;
  const length = post.body.trim().length;
  if (status === "published" && length < MIN_BODY) {
    return {
      error: `The saved article has ${length} characters; publishing needs at least ${MIN_BODY}. Write more in the Article box, click Save post, then Publish.`,
    };
  }
  const { error } = await db()
    .from("posts")
    .update({ status, published_at: status === "published" ? (post.published_at ?? new Date().toISOString()) : post.published_at })
    .eq("id", id);
  if (error) return { error: `Could not update: ${error.message}` };
  updateTag(CONTENT_TAG);
  return { ok: status === "published" ? "Published." : "Moved back to drafts." };
}

export async function deletePost(id: string): Promise<void> {
  await requireAdmin();
  const { data: post } = await db().from("posts").select("cover_url").eq("id", id).maybeSingle();
  await db().from("posts").delete().eq("id", id);
  const path = post?.cover_url && storagePath(post.cover_url);
  if (path) await db().storage.from(BUCKET).remove([path]);
  updateTag(CONTENT_TAG);
  redirect("/admin/content");
}

function storagePath(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

/** Cover photo: resized to 1600px wide WebP, stored with the product photos under blog/. */
export async function uploadPostCover(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { fieldErrors: { file: "Choose a photo." } };
  if (file.size > MAX_COVER_BYTES) return { fieldErrors: { file: "Photo is over 5 MB." } };

  let body: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input).metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
      return { fieldErrors: { file: "Only JPG, PNG or WebP photos." } };
    }
    body = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    return { fieldErrors: { file: "Could not read this photo." } };
  }

  const { data: post } = await db().from("posts").select("cover_url").eq("id", id).maybeSingle();
  if (!post) return { error: "Post not found." };
  const path = `blog/${id}/cover-${crypto.randomUUID()}.webp`;
  const up = await db().storage.from(BUCKET).upload(path, body, { contentType: "image/webp", cacheControl: "31536000" });
  if (up.error) return { error: `Upload failed: ${up.error.message}` };
  const url = db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { error } = await db().from("posts").update({ cover_url: url }).eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };
  const old = post.cover_url && storagePath(post.cover_url);
  if (old) await db().storage.from(BUCKET).remove([old]);
  updateTag(CONTENT_TAG);
  return { ok: "Cover photo saved." };
}
