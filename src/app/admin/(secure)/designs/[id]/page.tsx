import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DesignDetails, PublishPanel, SizePicker, StockGrid, type EditorDesign } from "@/components/admin/design-editor";
import { PhotosPanel } from "@/components/admin/photos-panel";
import { Notice, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default function AdminDesignPage({ params, searchParams }: PageProps<"/admin/designs/[id]">) {
  return (
    <Suspense fallback={<p className="font-mono text-sm text-muted uppercase">Loading…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/designs/[id]">["params"];
  searchParams: PageProps<"/admin/designs/[id]">["searchParams"];
}) {
  await requireAdmin();
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const select =
    "id, slug, name, description, garment_type, print_method, version_a_label, version_b_label, has_versions, price, compare_at_price, sizes, status, sort_order, design_colours(id, name, hex, sort_order), variants(id, sku, colour_id, version, size, stock, reserved), design_images(id, slot, version, colour_id, url, alt, sort_order, palette)";
  const load = (cols: string) => db().from("designs").select(cols).eq("id", id).maybeSingle();
  const first = await load(select);
  // Before the palette migration has run, open the editor without photo colours.
  const { data } =
    first.error && /palette/.test(first.error.message) ? await load(select.replace(", palette)", ")")) : first;
  if (!data) notFound();
  const design = data as unknown as EditorDesign;

  return (
    <div className="space-y-6">
      <Link href="/admin/designs" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
        ← All designs
      </Link>
      <PageHeader
        title={design.name}
        sub={`/${design.slug}`}
        actions={
          design.status === "live" ? (
            <Link
              href={`/product/${design.slug}`}
              className="font-mono text-xs font-bold uppercase underline underline-offset-2"
            >
              View on shop →
            </Link>
          ) : null
        }
      />
      {isNew && (
        <Notice>
          Design created as a draft. Next: set the price, create stock rows, add a front photo for each version, then
          put it live.
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <DesignDetails design={design} />
          <SizePicker design={design} />
          <StockGrid design={design} />
          <PhotosPanel
            designId={design.id}
            images={design.design_images}
            labels={{ a: design.version_a_label, b: design.version_b_label }}
            hasVersions={design.has_versions}
            colours={[...design.design_colours].sort((a, b) => a.sort_order - b.sort_order)}
          />
        </div>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <PublishPanel design={design} />
        </div>
      </div>
    </div>
  );
}
