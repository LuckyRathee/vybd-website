"use client";

import { useActionState, useState } from "react";
import { createDesign, type ActionState } from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { GARMENT_COLOUR_NAMES, GARMENT_COLOURS } from "@/lib/colours";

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
  const [hasVersions, setHasVersions] = useState(false);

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
          <Field label="Garment type" error={fe.garment_type}>
            <select name="garment_type" defaultValue="" className={inputClass}>
              <option value="">Not set yet</option>
              <option value="pullover">Pullover</option>
              <option value="zipper">Zipper</option>
            </select>
          </Field>
          <fieldset>
            <legend className="text-sm font-bold">Colours</legend>
            <p className="font-mono text-[10px] text-muted uppercase">Tick every colour it&apos;s made in; the earliest in this list is the default</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {GARMENT_COLOUR_NAMES.map((name, i) => (
                <label
                  key={name}
                  className="flex cursor-pointer items-center gap-2 rounded-full border-[2.5px] border-ink bg-white py-1 pr-3 pl-1 text-sm font-bold has-[:checked]:shadow-hard-red"
                >
                  <input type="checkbox" name="colours" value={name} defaultChecked={i === 0} className="sr-only" />
                  <span className="size-6 rounded-full border-[2px] border-ink" style={{ background: GARMENT_COLOURS[name] }} />
                  {name}
                </label>
              ))}
            </div>
            {fe.colours && <span className="mt-1 block text-xs font-bold text-red">{fe.colours}</span>}
          </fieldset>
          <Field label="Description" hint="Shown on the product page">
            <textarea name="description" rows={3} className={`${inputClass} h-auto py-2`} />
          </Field>
        </div>
      </Panel>

      <Panel title="Versions and price">
        <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border-[2.5px] border-ink bg-paper p-3">
          <input
            type="checkbox"
            name="has_versions"
            checked={hasVersions}
            onChange={(e) => setHasVersions(e.target.checked)}
            className="mt-1 size-5 accent-[#c4161c]"
          />
          <span className="text-sm">
            <span className="block font-bold">Comes in two matching versions (A and B)</span>
            <span className="text-muted">For designs whose artwork lines up across two hoodies. Leave off for a single hoodie. This can&apos;t be changed later.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {hasVersions && (
            <>
              <Field label="Version A label">
                <input name="version_a_label" defaultValue="Version A" className={inputClass} />
              </Field>
              <Field label="Version B label">
                <input name="version_b_label" defaultValue="Version B" className={inputClass} />
              </Field>
            </>
          )}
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
