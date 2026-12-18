import { notFound } from "next/navigation";
import { ClearAttention, OrderControls } from "@/components/admin/order-controls";
import { ShipmentPanel } from "@/components/admin/shipment-panel";
import { PageHeader, Panel, rupees, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { shiprocketConfig } from "@/lib/shiprocket-booking";
import { db } from "@/lib/supabase/admin";

export const instant = false;

const when = (t: string | null) =>
  t ? new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : null;

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const staff = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: o } = await db()
    .from("orders")
    .select(
      "*, order_lines(design_name, version_label, colour_name, size, quantity, unit_price, sku, parcel), payments(gateway_order_id, gateway_payment_id, status, method, amount, refund_reference), order_updates(id, message, location, created_at)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();

  type L = { design_name: string; version_label: string; colour_name: string; size: string; quantity: number; unit_price: number; sku: string; parcel?: number };
  type P = { gateway_order_id: string; gateway_payment_id: string | null; status: string; method: string | null; amount: number; refund_reference: string | null };
  const lines = o.order_lines as L[];
  const twoParcels = !!o.ship2_name;
  const payments = o.payments as P[];
  type U = { id: string; message: string; location: string; created_at: string };
  const updates = ((o.order_updates ?? []) as U[]).sort((a, b) => b.created_at.localeCompare(a.created_at));

  const shipment = { courier: o.courier, tracking_number: o.tracking_number, tracking_url: o.tracking_url, expected_delivery: o.expected_delivery };
  const srParcels = [
    {
      label: twoParcels ? `Parcel 1 · ${o.customer_name}` : "Parcel",
      stage: o.sr_stage,
      status: o.sr_status,
      labelUrl: o.sr_label_url,
      courier: o.courier,
      awb: o.tracking_number,
      manual: !o.sr_stage && !!o.tracking_number,
    },
    ...(twoParcels
      ? [
          {
            label: `Parcel 2 · ${o.ship2_name}`,
            stage: o.parcel2_sr_stage,
            status: o.parcel2_sr_status,
            labelUrl: o.parcel2_sr_label_url,
            courier: o.parcel2_courier,
            awb: o.parcel2_tracking_number,
            manual: !o.parcel2_sr_stage && !!o.parcel2_tracking_number,
          },
        ]
      : []),
  ];
  const srOn = Boolean(await shiprocketConfig());

  const timeline = [
    ["Placed", o.created_at],
    ["Paid", o.paid_at],
    ["Packed", o.packed_at],
    ["Shipped", o.shipped_at],
    ["Delivered", o.delivered_at],
    ["Cancelled", o.cancelled_at],
    ["Refunded", o.refunded_at],
  ].filter(([, t]) => t) as [string, string][];

  return (
    <div className="space-y-6">
      <PageHeader title={<span className="font-mono">{o.number}</span>} sub={<StatusPill status={o.status} />} />

      {o.attention && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-red bg-red/10 p-4 font-bold text-red">
          <span>⚠ {o.attention}</span>
          <ClearAttention id={o.id} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Items">
            <ul className="space-y-3">
              {lines.map((l) => (
                <li key={l.sku} className="flex justify-between gap-3 text-sm">
                  <span>
                    <span className="font-bold">{l.design_name}</span> ×{l.quantity}
                    {twoParcels && (
                      <span className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${l.parcel === 2 ? "bg-red text-paper" : "bg-ink/10"}`}>
                        Parcel {l.parcel ?? 1} · {l.parcel === 2 ? o.ship2_name : o.customer_name}
                      </span>
                    )}
                    <span className="block font-mono text-xs text-muted uppercase">
                      {[l.colour_name, l.version_label, `Size ${l.size}`].filter(Boolean).join(" · ")} · {l.sku}
                    </span>
                  </span>
                  <span className="font-mono">{rupees(l.unit_price * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t-[2px] border-ink/10 pt-3 font-mono text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>{o.coupon_code ? `Discounts (pair price, code ${o.coupon_code})` : "Pair price"}</dt><dd>−{rupees(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{o.shipping_fee ? rupees(o.shipping_fee) : "Free"}</dd></div>
              <div className="flex justify-between font-bold"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
            </dl>
          </Panel>
          <OrderControls id={o.id} status={o.status} isOwner={staff.role === "owner"} shipment={shipment} />
          <ShipmentPanel
            id={o.id}
            status={o.status}
            shipment={shipment}
            shiprocket={{ on: srOn, parcels: srParcels }}
            parcel2={
              twoParcels
                ? { courier: o.parcel2_courier, tracking_number: o.parcel2_tracking_number, tracking_url: o.parcel2_tracking_url }
                : null
            }
            updates={updates}
          />
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-bold">{o.customer_name}</p>
            <p className="text-sm">
              <a className="underline" href={`tel:+91${o.phone}`}>+91 {o.phone}</a>
              <br />
              <a className="underline" href={`mailto:${o.email}`}>{o.email}</a>
            </p>
            <p className="mt-3 text-sm">
              {o.ship_line1}
              {o.ship_line2 && <><br />{o.ship_line2}</>}
              <br />
              {o.ship_city}, {o.ship_state} {o.ship_pincode}
            </p>
          </Panel>
          {twoParcels && (
            <Panel title="Parcel 2 goes to">
              <p className="font-bold">{o.ship2_name}</p>
              <p className="text-sm">
                <a className="underline" href={`tel:+91${o.ship2_phone}`}>+91 {o.ship2_phone}</a>
              </p>
              <p className="mt-3 text-sm">
                {o.ship2_line1}
                {o.ship2_line2 && <><br />{o.ship2_line2}</>}
                <br />
                {o.ship2_city}, {o.ship2_state} {o.ship2_pincode}
              </p>
            </Panel>
          )}
          <Panel title="Payment">
            {payments.length === 0 ? (
              <p className="text-sm text-muted">No payment started.</p>
            ) : (
              payments.map((p) => (
                <dl key={p.gateway_order_id} className="space-y-1 font-mono text-xs">
                  <div className="flex justify-between gap-2"><dt>Status</dt><dd className="font-bold uppercase">{p.status}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Method</dt><dd>{p.method ?? "—"}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Amount</dt><dd>{rupees(p.amount)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Payment</dt><dd className="break-all">{p.gateway_payment_id ?? "—"}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Razorpay order</dt><dd className="break-all">{p.gateway_order_id}</dd></div>
                  {p.refund_reference && <div className="flex justify-between gap-2"><dt>Refund</dt><dd>{p.refund_reference}</dd></div>}
                </dl>
              ))
            )}
          </Panel>
          <Panel title="Timeline">
            <ul className="space-y-1 font-mono text-xs">
              {timeline.map(([label, t]) => (
                <li key={label} className="flex justify-between"><span className="uppercase">{label}</span><span>{when(t)}</span></li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
