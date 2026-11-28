import Link from "next/link";
import { PageHeader, rupees, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminDesignsPage() {
  // Pages render alongside the layout, so each one checks access itself.
  await requireAdmin();
  const { data, error } = await db()
    .from("designs")
    .select("id, slug, name, status, price, garment_type, variants(stock, reserved)")
    .order("sort_order");

  return (
    <div className="space-y-6">
      <PageHeader
        title={<>De<em>signs</em></>}
        sub={`${data?.length ?? 0} in the catalogue · click a design to edit`}
        actions={
          <Link
            href="/admin/designs/new"
            className="inline-flex min-h-11 items-center rounded-[12px] border-[3px] border-ink bg-red px-4 text-sm font-bold text-white uppercase shadow-hard-sm"
          >
            + New design
          </Link>
        }
      />
      {error && <p className="text-red">Could not load designs: {error.message}</p>}

      <div className="overflow-hidden rounded-2xl border-[3px] border-ink bg-white shadow-hard-sm">
        {/* Column labels (wider screens) */}
        <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr_1.25rem] gap-4 bg-ink px-4 py-3 font-mono text-[11px] text-paper uppercase md:grid">
          <span>Design</span>
          <span>Type</span>
          <span>Price</span>
          <span>In stock</span>
          <span>Status</span>
          <span />
        </div>

        <ul className="divide-y-[2px] divide-ink/10">
          {(data ?? []).map((d) => {
            const v = d.variants as { stock: number; reserved: number }[];
            const units = v.reduce((n, x) => n + x.stock - x.reserved, 0);
            return (
              <li key={d.id}>
                {/* The whole row is one link */}
                <Link
                  href={`/admin/designs/${d.id}`}
                  aria-label={`Edit ${d.name}`}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-paper focus-visible:bg-paper md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1.25rem]"
                >
                  <span>
                    <span className="font-bold group-hover:text-red">{d.name}</span>
                    <span className="block font-mono text-[11px] text-muted">/{d.slug}</span>
                  </span>

                  <span className="hidden capitalize md:block">
                    {d.garment_type ?? <span className="text-muted">not set</span>}
                  </span>
                  <span className="hidden font-mono md:block">{rupees(d.price)}</span>
                  <span className="hidden font-mono md:block">
                    {v.length === 0 ? <span className="text-muted">no rows</span> : units}
                  </span>

                  <span>
                    <StatusPill status={d.status} />
                  </span>
                  <span aria-hidden className="hidden font-bold transition-transform group-hover:translate-x-1 md:block">
                    →
                  </span>

                  {/* Compact details on phones */}
                  <span className="col-span-2 flex flex-wrap gap-x-4 font-mono text-xs text-muted md:hidden">
                    <span className="capitalize">{d.garment_type ?? "type not set"}</span>
                    <span>{rupees(d.price)}</span>
                    <span>{v.length === 0 ? "no stock rows" : `${units} in stock`}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
