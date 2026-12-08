import Link from "next/link";
import { PageHeader, Panel, rupees, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminOrdersPage() {
  await requireAdmin();
  // Free stock held by checkouts that were never paid.
  await db().rpc("expire_orders");
  const { data, error } = await db()
    .from("orders")
    .select("id, number, status, customer_name, ship_city, total, created_at, attention")
    .neq("status", "pending_payment")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <PageHeader title={<>Or<em>ders</em></>} sub="Paid and later; unpaid checkouts are hidden" />
      {error && <p className="text-red">Could not load orders: {error.message}</p>}
      {(data ?? []).length === 0 ? (
        <Panel>
          <p className="font-display text-3xl uppercase">No orders yet.</p>
          <p className="mt-2 text-sm text-muted">
            Paid orders appear here. Open one to pack, ship, cancel or mark a refund.
          </p>
        </Panel>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-[3px] border-ink bg-white shadow-hard-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-ink font-mono text-[11px] text-paper uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Placed</th>
              </tr>
            </thead>
            <tbody>
              {data!.map((o) => (
                <tr key={o.id} className="border-t-[2px] border-ink/10">
                  <td className="px-4 py-3 font-mono font-bold">
                    <Link href={`/admin/orders/${o.id}`} className="underline underline-offset-2">
                      {o.number}
                    </Link>
                    {o.attention && <span className="ml-2 text-red" title={o.attention}>⚠</span>}
                  </td>
                  <td className="px-4 py-3">
                    {o.customer_name}
                    <span className="block text-xs text-muted">{o.ship_city}</span>
                  </td>
                  <td className="px-4 py-3 font-mono">{rupees(o.total)}</td>
                  <td className="px-4 py-3"><StatusPill status={o.status} /></td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
