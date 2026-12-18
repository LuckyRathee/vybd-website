import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { Suspense } from "react";
import { ContentPage } from "@/components/content-page";
import { OrderTracking } from "@/components/order-tracking";
import { ButtonLink } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import { toTracking, TRACKING_COLUMNS } from "@/lib/shipping";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function OrderPage({ params, searchParams }: PageProps<"/order/[number]">) {
  return (
    <ContentPage
      eyebrow="Order"
      title={
        <>
          Got <em>it.</em>
        </>
      }
    >
      <Suspense fallback={<div className="h-24 rounded-2xl bg-ink/10" />}>
        <OrderDetails params={params} searchParams={searchParams} />
      </Suspense>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/track" variant="secondary">
          Track order
        </ButtonLink>
        <ButtonLink href="/shop">Keep shopping →</ButtonLink>
      </div>
    </ContentPage>
  );
}

type Line = {
  design_name: string;
  version_label: string;
  colour_name: string;
  size: string;
  quantity: number;
  unit_price: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function OrderDetails({
  params,
  searchParams,
}: {
  params: PageProps<"/order/[number]">["params"];
  searchParams: PageProps<"/order/[number]">["searchParams"];
}) {
  const { number: rawNumber } = await params;
  const { k } = await searchParams;
  const number = decodeURIComponent(rawNumber).slice(0, 40);
  const key = typeof k === "string" ? k : "";

  // The order number alone never shows personal details: the link's key must match.
  const order =
    hasDatabase() && UUID.test(key)
      ? (
          await db()
            .from("orders")
            .select(
              "number, status, customer_name, email, ship_line1, ship_line2, ship_city, ship_state, ship_pincode, ship2_name, ship2_line1, ship2_line2, ship2_city, ship2_state, ship2_pincode, subtotal, discount, coupon_code, shipping_fee, total, order_lines(design_name, version_label, colour_name, size, quantity, unit_price)",
            )
            .eq("number", number)
            .eq("access_key", key)
            .maybeSingle()
        ).data
      : null;

  if (!order) {
    return (
      <p className="font-mono text-sm uppercase">
        Order <span className="font-bold">{number}</span>. Use the link from your confirmation to see its details.
      </p>
    );
  }

  const lines = (order.order_lines ?? []) as Line[];
  const confirming = order.status === "pending_payment";
  const unpaid = order.status === "expired";
  // Paid after the hold ran out and a size sold out since: shown with its tracking card.
  const paid = !confirming && !unpaid;
  const tracked = paid
    ? (await db().from("orders").select(TRACKING_COLUMNS).eq("number", order.number).eq("access_key", key).maybeSingle()).data
    : null;
  const shipping = tracked ? toTracking(tracked) : null;

  return (
    <div className="space-y-5">
      {!shipping && (
        <p className="font-mono text-sm uppercase">
          Order <span className="font-bold">{order.number}</span> ·{" "}
          {paid ? <span className="font-bold text-red">Paid</span> : unpaid ? "Not paid" : "Confirming payment"}
        </p>
      )}
      <p>
        Thanks, {order.customer_name.split(" ")[0]}.{" "}
        {paid
          ? "Its progress shows below."
          : unpaid
            ? "This order wasn't paid in time, so it was closed. If money left your account for it, contact us with this order number."
            : "This page updates by itself once Razorpay confirms the payment. Please don't pay again."}{" "}
        Keep this page&apos;s link to check your order later.
      </p>
      {confirming && <AutoRefresh />}

      {shipping && <OrderTracking t={shipping} showItems={false} />}

      <ul className="space-y-2 rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
        {lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-3 text-sm">
            <span>
              <span className="font-bold">{l.design_name}</span>
              <span className="block font-mono text-[0.6875rem] text-muted uppercase">
                {[l.colour_name, l.version_label, `Size ${l.size}`].filter(Boolean).join(" · ")} · ×{l.quantity}
              </span>
            </span>
            <span className="font-mono font-bold">{formatPrice(l.unit_price * l.quantity)}</span>
          </li>
        ))}
        <li className="space-y-1 border-t-[2.5px] border-dashed border-ink/25 pt-3 font-mono text-sm">
          <Row label="Subtotal" value={formatPrice(order.subtotal)} />
          {order.discount > 0 && <Row label={order.coupon_code ? `Discounts (incl. ${order.coupon_code})` : "Pair price"} value={`−${formatPrice(order.discount)}`} />}
          <Row label="Shipping" value={order.shipping_fee ? formatPrice(order.shipping_fee) : "Free"} />
          <Row label={paid ? "Paid" : "To pay"} value={formatPrice(order.total)} bold />
        </li>
      </ul>

      <div className="text-sm">
        <p className="font-mono text-xs font-bold uppercase">Delivering to</p>
        <p className="mt-1">
          {order.customer_name}
          <br />
          {order.ship_line1}
          {order.ship_line2 && (
            <>
              <br />
              {order.ship_line2}
            </>
          )}
          <br />
          {order.ship_city}, {order.ship_state} {order.ship_pincode}
        </p>
        {order.ship2_name && (
          <>
            <p className="mt-4 font-mono text-xs font-bold uppercase">Parcel 2 goes to</p>
            <p className="mt-1">
              {order.ship2_name}
              <br />
              {order.ship2_line1}
              {order.ship2_line2 && (
                <>
                  <br />
                  {order.ship2_line2}
                </>
              )}
              <br />
              {order.ship2_city}, {order.ship2_state} {order.ship2_pincode}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between uppercase ${bold ? "pt-1 text-base font-bold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
