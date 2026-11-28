"use client";

import { useActionState, useState } from "react";
import { createDesign, type ActionState } from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function NewDesignForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createDesign, {});
  const fe = state.fieldErrors ?? {};
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  return (
    <form action={action} className="space-y-6">
      <Panel title="The basics">
        <div className="space-y-4">
          <Field label="Name" error={fe.name}>
            <input
              name="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(toSlug(e.target.value));
              }}
              placeholder="e.g. Night Moth"
              className={inputClass}
              aria-invalid={!!fe.name || undefined}
            />
          </Field>
          <Field label="Web address" hint={`vybd.../product/${slug || "…"}`} error={fe.slug}>
            <input
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlug(toSlug(e.target.value));
                setSlugEdited(true);
              }}
              className={`${inputClass} font-mono`}
              aria-invalid={!!fe.slug || undefined}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Garment type" error={fe.garment_type}>
              <select name="garment_type" defaultValue="" className={inputClass}>
                <option value="">Not set yet</option>
                <option value="pullover">Pullover</option>
                <option value="zipper">Zipper</option>
              </select>
            </Field>
            <Field label="Garment colour" error={fe.colour}>
              <select name="colour" defaultValue="Black" className={inputClass}>
                <option>Black</option>
                <option>Charcoal</option>
                <option>Off-white</option>
              </select>
            </Field>
          </div>
          <Field label="Description" hint="Shown on the product page">
            <textarea name="description" rows={3} className={`${inputClass} h-auto py-2`} />
          </Field>
        </div>
      </Panel>

      <Panel title="Versions and price">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Version A label">
            <input name="version_a_label" defaultValue="Version A" className={inputClass} />
          </Field>
          <Field label="Version B label">
            <input name="version_b_label" defaultValue="Version B" className={inputClass} />
          </Field>
          <Field label="Price per hoodie (₹)" hint="Optional for now" error={fe.price}>
            <input name="price" inputMode="decimal" placeholder="e.g. 1999" className={`${inputClass} font-mono`} />
          </Field>
        </div>
      </Panel>

      {state.error && <Notice tone="error">{state.error}</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create design →"}
        </Button>
        <p className="text-sm text-muted">It starts as a draft. Nothing shows on the shop until you put it live.</p>
      </div>
    </form>
  );
}
