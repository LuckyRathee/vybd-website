"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { deleteImage, moveImage, updateImageAlt, uploadImage, type ActionState } from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

export type EditorImage = {
  id: string;
  slot: string;
  version: "a" | "b" | null;
  colour_id: string | null;
  url: string;
  alt: string;
  sort_order: number;
};

const SLOT_INFO: { slot: string; label: string; hint: string; perVersion: boolean }[] = [
  { slot: "front", label: "Front", hint: "Main photo, one hoodie. Needed before going live.", perVersion: true },
  { slot: "back", label: "Back", hint: "Back of the hoodie.", perVersion: false },
  { slot: "on_model", label: "On model", hint: "Someone wearing it.", perVersion: false },
  { slot: "detail", label: "Detail", hint: "Close-up of the print or fabric.", perVersion: false },
  { slot: "connector", label: "Connector", hint: "Close-up of the connector.", perVersion: false },
  { slot: "side_by_side", label: "Side by side", hint: "Both versions together. Shown small.", perVersion: false },
  {
    slot: "cutout",
    label: "Rack cut-out",
    hint: "Transparent PNG/WebP of the hoodie on its hanger, front-facing. Used on the home page rack.",
    perVersion: true,
  },
];

type Colour = { id: string; name: string; hex: string };

export function PhotosPanel({
  designId,
  images,
  labels,
  hasVersions,
  colours,
}: {
  designId: string;
  images: EditorImage[];
  labels: { a: string; b: string };
  hasVersions: boolean;
  colours: Colour[];
}) {
  const sorted = [...images].sort((x, y) => x.sort_order - y.sort_order);
  const colourName = (id: string | null) => (id ? (colours.find((c) => c.id === id)?.name ?? null) : null);
  return (
    <Panel title="Photos">
      <p className="-mt-2 mb-5 text-sm text-muted">
        JPG, PNG or WebP, up to 5 MB each. Square or 4:5 photos look best.
        {colours.length > 1 && " Pick a colour when uploading, or leave it on All colours for shots that fit every colour."}
      </p>
      <div className="space-y-6">
        {SLOT_INFO.map((info) => {
          const inSlot = sorted.filter((i) => i.slot === info.slot);
          return (
            <section key={info.slot} className="border-t-[2px] border-ink/10 pt-5 first:border-0 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl uppercase">{info.label}</h3>
                <p className="font-mono text-[11px] text-muted">{info.hint}</p>
              </div>

              {info.perVersion && hasVersions ? (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  {(["a", "b"] as const).map((v) => (
                    <div key={v}>
                      <p className="mb-2 text-sm font-bold">{labels[v]}</p>
                      <PhotoList images={inSlot.filter((i) => i.version === v)} all={sorted} colourName={colourName} />
                      <UploadForm designId={designId} slot={info.slot} version={v} colours={colours} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3">
                  <PhotoList images={inSlot} all={sorted} colourName={colourName} />
                  <UploadForm designId={designId} slot={info.slot} version={info.perVersion ? "a" : null} colours={colours} />
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Panel>
  );
}

function PhotoList({
  images,
  all,
  colourName,
}: {
  images: EditorImage[];
  all: EditorImage[];
  colourName: (id: string | null) => string | null;
}) {
  if (images.length === 0) return null;
  return (
    <ul className="mb-3 grid grid-cols-2 gap-3">
      {images.map((img) => (
        <PhotoCard
          key={img.id}
          img={img}
          colour={colourName(img.colour_id)}
          isFirst={all[0]?.id === img.id}
          isLast={all.at(-1)?.id === img.id}
        />
      ))}
    </ul>
  );
}

function PhotoCard({ img, colour, isFirst, isLast }: { img: EditorImage; colour: string | null; isFirst: boolean; isLast: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [alt, setAlt] = useState(img.alt);
  const [msg, setMsg] = useState<ActionState>({});

  const run = (fn: () => Promise<ActionState>) =>
    start(async () => {
      const r = await fn();
      setMsg(r);
      if (r.ok) router.refresh();
    });

  return (
    <li className="overflow-hidden rounded-xl border-[2.5px] border-ink bg-paper">
      <div className="relative aspect-square bg-ink">
        <Image src={img.url} alt={img.alt} fill sizes="200px" className="object-cover" />
        {colour && (
          <span className="absolute top-1.5 left-1.5 rounded border-[2px] border-ink bg-paper px-1.5 font-mono text-[10px] font-bold uppercase">
            {colour}
          </span>
        )}
      </div>
      <div className="space-y-2 p-2">
        <input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          onBlur={() => alt !== img.alt && run(() => updateImageAlt(img.id, alt))}
          aria-label="Photo description"
          className="h-9 w-full rounded-lg border-[2px] border-ink bg-white px-2 text-xs"
        />
        <div className="flex items-center justify-between gap-1">
          <span className="flex gap-1">
            <IconButton label="Move earlier" disabled={busy || isFirst} onClick={() => run(() => moveImage(img.id, "up"))}>
              ↑
            </IconButton>
            <IconButton label="Move later" disabled={busy || isLast} onClick={() => run(() => moveImage(img.id, "down"))}>
              ↓
            </IconButton>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Delete this photo? This cannot be undone.")) run(() => deleteImage(img.id));
            }}
            className="rounded-md px-2 py-1 font-mono text-[11px] font-bold text-red uppercase hover:bg-red hover:text-white disabled:opacity-40"
          >
            Delete
          </button>
        </div>
        {msg.error && <p className="text-xs font-bold text-red">{msg.error}</p>}
      </div>
    </li>
  );
}

function IconButton({ label, children, ...props }: { label: string; children: React.ReactNode } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center rounded-md border-[2px] border-ink bg-white font-bold disabled:opacity-30"
      {...props}
    >
      {children}
    </button>
  );
}

function UploadForm({
  designId,
  slot,
  version,
  colours,
}: {
  designId: string;
  slot: string;
  version: "a" | "b" | null;
  colours: Colour[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(uploadImage.bind(null, designId), {});
  const fe = state.fieldErrors ?? {};

  // Clear the preview once an upload succeeds (state adjusted during render, not in an effect).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setPreview(null);
  }

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <form ref={formRef} action={action} className="space-y-2 rounded-xl border-[2px] border-dashed border-ink/40 p-3">
      <input type="hidden" name="slot" value={slot} />
      <input type="hidden" name="version" value={version ?? ""} />
      {colours.length > 1 && (
        <Field label="Colour" error={fe.colour}>
          <select name="colour" defaultValue="" className={`${inputClass} h-10 text-sm`}>
            <option value="">All colours</option>
            {colours.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="flex items-center gap-3">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of a file not uploaded yet
          <img src={preview} alt="" className="size-14 shrink-0 rounded-lg border-[2px] border-ink object-cover" />
        )}
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
          className="w-full text-xs file:mr-2 file:rounded-lg file:border-[2px] file:border-ink file:bg-white file:px-3 file:py-1.5 file:font-bold"
        />
      </div>
      {fe.file && <p className="text-xs font-bold text-red">{fe.file}</p>}
      <Field label="Description" hint="For screen readers and search" error={fe.alt}>
        <input name="alt" placeholder="e.g. Black hoodie with a red phoenix, front" className={`${inputClass} h-10 text-sm`} />
      </Field>
      {(fe.slot || fe.version) && <p className="text-xs font-bold text-red">{fe.slot ?? fe.version}</p>}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Button type="submit" disabled={pending} className="min-h-10 text-xs">
        {pending ? "Uploading…" : "Upload photo"}
      </Button>
    </form>
  );
}
