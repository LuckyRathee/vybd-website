import Link from "next/link";
import { PageHeader, Panel, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/admin";


/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminOverviewPage() {
  // Pages render alongside the layout, so each one checks access itself.
  await requireAdmin();
  const [designs, variants, orders] = await Promise.all([
    db().from("designs").select("id, name, status, price, garment_type").order("sort_order"),
    db().from("variants").select("sku, stock, reserved, designs(name, status)").order("sku"),
    db().from("orders").select("status"),
  ]);

  const designRows = designs.data ?? [];
  const live = designRows.filter((d) => d.status === "live").length;
  const orderRows = orders.data ?? [];
  const count = (s: string) => orderRows.filter((o) => o.status === s).length;
  const low = (variants.data ?? []).filter((v) => v.stock - v.reserved <= 2);

  const tiles = [
    { label: "Live designs", value: `${live} / ${designRows.length}` },
    { label: "To pack", value: count("paid") },
    { label: "To ship", value: count("packed") },
    { label: "Orders total", value: orderRows.length },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={<>Over<em>view</em></>} sub="Store at a glance" />

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label} className="rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
            <p className="font-mono text-[11px] font-bold text-muted uppercase">{t.label}</p>
            <p className="mt-1 font-display text-4xl">{t.value}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Designs">
          <ul className="divide-y-[2px] divide-ink/10">
            {designRows.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/admin/designs/${d.id}`}
                  className="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-paper"
                >
                  <span className="font-bold group-hover:text-red">{d.name}</span>
                  <span className="flex items-center gap-2">
                    {d.price === null && <span className="font-mono text-[11px] text-muted uppercase">no price</span>}
                    <StatusPill status={d.status} />
                    <span aria-hidden className="font-bold">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Low stock">
          {(variants.data ?? []).length === 0 ? (
            <p className="text-sm text-muted">No stock rows yet. Open a design to create them.</p>
          ) : low.length === 0 ? (
            <p className="text-sm text-muted">Nothing at 2 or fewer.</p>
          ) : (
            <ul className="max-h-72 divide-y-[2px] divide-ink/10 overflow-y-auto">
              {low.map((v) => (
                <li key={v.sku} className="flex items-center justify-between py-2 font-mono text-xs">
                  <span>{v.sku}</span>
                  <span className="font-bold">{v.stock - v.reserved} left</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
