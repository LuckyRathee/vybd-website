"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { createPost, deletePost, savePost, saveSitePage, setPostStatus, uploadPostCover } from "@/app/admin/content-actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

const areaClass =
  "mt-1.5 block w-full rounded-xl border-[3px] border-ink bg-white p-3 font-mono text-sm leading-relaxed outline-none focus:shadow-hard-red";

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`font-mono text-[10px] ${value.length > max ? "text-red" : "text-muted"}`}>
      {value.length}/{max}
    </span>
  );
}

export function MarkdownHelp() {
  return (
    <details className="text-xs">
      <summary className="cursor-pointer font-bold">Formatting help</summary>
      <ul className="mt-2 space-y-1 font-mono">
        <li>## Heading · ### Smaller heading</li>
        <li>**bold** · *italic* · [link text](https://…)</li>
        <li>- list item · 1. numbered item · &gt; quote</li>
        <li>![photo description](https://…) for a photo</li>
        <li>Leave an empty line between paragraphs.</li>
      </ul>
    </details>
  );
}

export type AboutDraft = { title: string; intro: string; body: string; meta_description: string };

export function AboutEditor({ page }: { page: AboutDraft }) {
  return (
    <SitePageEditor
      slug="about"
      heading="About page"
      viewHref="/about"
      page={page}
      bodyLabel="The story"
      bodyPlaceholder="Who VYBD is, why it started, how the hoodies are made…"
    />
  );
}

export function SitePageEditor({
  slug,
  heading,
  viewHref,
  page,
  bodyLabel = "Page text",
  bodyPlaceholder,
}: {
  slug: string;
  heading: string;
  viewHref: string;
  page: AboutDraft;
  bodyLabel?: string;
  bodyPlaceholder?: string;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveSitePage.bind(null, slug), {});
  const [meta, setMeta] = useState(page.meta_description);
  const fe = state.fieldErrors ?? {};
  return (
    <Panel title={heading}>
      <form action={action} className="space-y-4">
        <Field label="Title" error={fe.title}>
          <input name="title" defaultValue={page.title} maxLength={80} className={inputClass} />
        </Field>
        <Field label="Intro line" hint="Under the title">
          <input name="intro" defaultValue={page.intro} maxLength={300} className={inputClass} />
        </Field>
        <label className="block">
          <span className="text-sm font-bold">{bodyLabel}</span>
          <textarea name="body" defaultValue={page.body} rows={18} className={areaClass} placeholder={bodyPlaceholder} />
        </label>
        <MarkdownHelp />
        <label className="block">
          <span className="flex justify-between text-sm font-bold">
            Google description <Counter value={meta} max={160} />
          </span>
          <textarea name="meta_description" value={meta} onChange={(e) => setMeta(e.target.value)} maxLength={170} rows={2} className={areaClass} />
        </label>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice>{state.ok}</Notice>}
        <div className="flex items-center gap-4">
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          <Link href={viewHref} target="_blank" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
            View page ↗
          </Link>
        </div>
      </form>
    </Panel>
  );
}

export function NewPostForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createPost, {});
  return (
    <form action={action} className="flex flex-wrap items-start gap-2">
      <div className="min-w-0 flex-1">
        <input name="title" placeholder="New post title" maxLength={120} className={`${inputClass} mt-0`} aria-label="New post title" />
        {state.fieldErrors?.title && <span className="mt-1 block text-xs font-bold text-red">{state.fieldErrors.title}</span>}
        {state.error && <span className="mt-1 block text-xs font-bold text-red">{state.error}</span>}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Creating…" : "New post"}</Button>
    </form>
  );
}

export type PostDraft = {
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
};

export function PostEditor({ post }: { post: PostDraft }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(savePost.bind(null, post.id), {});
  const [coverState, coverAction, uploading] = useActionState<ActionState, FormData>(uploadPostCover.bind(null, post.id), {});
  const [statusMsg, setStatusMsg] = useState<ActionState>({});
  const [busy, start] = useTransition();
  const [meta, setMeta] = useState(post.meta_description);
  const [excerpt, setExcerpt] = useState(post.excerpt);
  const fe = state.fieldErrors ?? {};
  const live = post.status === "published";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <Panel title="Post">
        <form action={action} className="space-y-4">
          <Field label="Title" error={fe.title}>
            <input name="title" defaultValue={post.title} maxLength={120} className={inputClass} />
          </Field>
          <Field label="Web address" hint={`vybd.shop/blog/…`} error={fe.slug}>
            <input name="slug" defaultValue={post.slug} maxLength={80} className={`${inputClass} font-mono`} />
          </Field>
          <label className="block">
            <span className="flex justify-between text-sm font-bold">
              Summary <Counter value={excerpt} max={300} />
            </span>
            <textarea name="excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} maxLength={300} rows={2} className={areaClass} placeholder="One or two lines shown on the blog list." />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Article</span>
            <textarea name="body" defaultValue={post.body} rows={22} className={areaClass} placeholder={"## A heading\n\nYour first paragraph…"} />
          </label>
          <MarkdownHelp />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Author">
              <input name="author_name" defaultValue={post.author_name} maxLength={60} className={inputClass} />
            </Field>
            <Field label="Cover photo description" hint="For screen readers and Google">
              <input name="cover_alt" defaultValue={post.cover_alt} maxLength={200} className={inputClass} />
            </Field>
          </div>
          <label className="block">
            <span className="flex justify-between text-sm font-bold">
              Google description <Counter value={meta} max={160} />
            </span>
            <textarea name="meta_description" value={meta} onChange={(e) => setMeta(e.target.value)} maxLength={170} rows={2} className={areaClass} placeholder="Empty = the summary is used." />
          </label>
          {state.error && <Notice tone="error">{state.error}</Notice>}
          {state.ok && <Notice>{state.ok}</Notice>}
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save post"}</Button>
        </form>
      </Panel>

      <div className="space-y-6">
        <Panel title="Publishing">
          <p className="text-sm">
            Status: <span className="font-bold uppercase">{live ? "Published" : "Draft"}</span>
          </p>
          <p className="mt-1 text-xs text-muted">Save your changes before publishing.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={busy}
              onClick={() => start(async () => setStatusMsg(await setPostStatus(post.id, live ? "draft" : "published")))}
            >
              {live ? "Unpublish" : "Publish"}
            </Button>
            {live && (
              <Link href={`/blog/${post.slug}`} target="_blank" className="self-center font-mono text-xs font-bold uppercase underline underline-offset-2">
                View post ↗
              </Link>
            )}
          </div>
          {statusMsg.error && <div className="mt-3"><Notice tone="error">{statusMsg.error}</Notice></div>}
          {statusMsg.ok && <div className="mt-3"><Notice>{statusMsg.ok}</Notice></div>}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Delete this post? This can't be undone.")) start(() => deletePost(post.id));
            }}
            className="mt-5 font-mono text-xs font-bold text-red uppercase underline underline-offset-2"
          >
            Delete post
          </button>
        </Panel>
        <Panel title="Cover photo">
          {post.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.cover_url} alt={post.cover_alt} className="mb-3 w-full rounded-xl border-[3px] border-ink" />
          )}
          <form action={coverAction} className="space-y-3">
            <input type="file" name="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" />
            {coverState.fieldErrors?.file && <span className="block text-xs font-bold text-red">{coverState.fieldErrors.file}</span>}
            {coverState.error && <Notice tone="error">{coverState.error}</Notice>}
            {coverState.ok && <Notice>{coverState.ok}</Notice>}
            <Button type="submit" disabled={uploading}>{uploading ? "Uploading…" : post.cover_url ? "Replace photo" : "Upload photo"}</Button>
            <p className="text-xs text-muted">Wide photos work best (about 1600 × 900). Also used when the post is shared.</p>
          </form>
        </Panel>
      </div>
    </div>
  );
}
