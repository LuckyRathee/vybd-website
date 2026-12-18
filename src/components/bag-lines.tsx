"use client";

import Link from "next/link";
import { useBag } from "@/components/bag-provider";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { lineKey, MAX_QTY_PER_LINE } from "@/lib/bag";
import { productHref, stageTone, variantLabel } from "@/lib/design-helpers";
import { formatPrice } from "@/lib/format";

/** The list of bag lines with quantity steppers; shared by the drawer and the bag page. */
export function BagLines({ onNavigate }: { onNavigate?: () => void }) {
  const { lines, setQty, remove } = useBag();

  return (
    <ul className="space-y-3">
      {lines.map((l) => {
        const key = lineKey(l);
        return (
          <li key={key} className="flex gap-3 rounded-2xl border-[3px] border-ink bg-white p-2.5 shadow-hard-sm">
            <Link
              href={productHref(l.design, l.colour, l.version)}
              onClick={onNavigate}
              className={`relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl ${thumbBg(l)}`}
            >
              <ProductVisual design={l.design} version={l.version} colour={l.colour} sizes="80px" artClassName="w-16" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={productHref(l.design, l.colour, l.version)}
                    onClick={onNavigate}
                    className="block truncate font-display text-xl leading-none uppercase"
                  >
                    {l.design.name}
                  </Link>
                  <p className="mt-1 font-mono text-[0.6875rem] text-muted uppercase">
                    {variantLabel(l.design, l.colour, l.version, l.size)}
                  </p>
                </div>
                <p className="font-mono text-sm font-bold whitespace-nowrap">
                  {l.unitPrice === null ? formatPrice(null) : formatPrice(l.unitPrice * l.qty)}
                </p>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div
                  className="flex items-center rounded-lg border-[2.5px] border-ink"
                  role="group"
                  aria-label={`Quantity of ${l.design.name}`}
                >
                  <button
                    type="button"
                    onClick={() => (l.qty > 1 ? setQty(key, l.qty - 1) : remove(key))}
                    className="flex size-10 items-center justify-center font-bold hover:bg-ink hover:text-paper"
                    aria-label="One fewer"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono text-sm font-bold" aria-live="polite">
                    {l.qty}
                  </span>
                  <button
                    type="button"
                    disabled={l.qty >= MAX_QTY_PER_LINE}
                    onClick={() => setQty(key, l.qty + 1)}
                    className="flex size-10 items-center justify-center font-bold hover:bg-ink hover:text-paper disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                    aria-label="One more"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(key)}
                  className="-my-3 py-3 font-mono text-[0.6875rem] font-bold uppercase underline underline-offset-2 hover:text-red"
                >
                  Remove
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** With `shippingFee` (checkout) the shipping charge and the amount to pay are shown too. */
export function BagSummary({
  shippingFee,
  coupon,
}: {
  shippingFee?: number | null;
  coupon?: { code: string; discount: number } | null;
}) {
  const { subtotal, count, pairs, pairDiscount, total: bagTotal } = useBag();
  const total = bagTotal === null ? null : bagTotal - (coupon?.discount ?? 0);
  const atCheckout = shippingFee !== undefined;
  return (
    <dl className="space-y-2 font-mono text-sm">
      <div className="flex justify-between">
        <dt className="uppercase">Subtotal ({count})</dt>
        <dd className={pairDiscount > 0 ? "" : "font-bold"}>{formatPrice(subtotal)}</dd>
      </div>
      {pairDiscount > 0 && (
        <>
          <div className="flex justify-between text-red">
            <dt className="uppercase">
              Pair price ({pairs} {pairs === 1 ? "pair" : "pairs"})
            </dt>
            <dd className="font-bold">−{formatPrice(pairDiscount)}</dd>
          </div>
          <div className="flex justify-between border-t-[2px] border-ink/20 pt-2">
            <dt className="uppercase">Total</dt>
            <dd className="font-bold">{formatPrice(bagTotal)}</dd>
          </div>
        </>
      )}
      {coupon && (
        <div className="flex justify-between text-red">
          <dt className="uppercase">Code {coupon.code}</dt>
          <dd className="font-bold">−{formatPrice(coupon.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="uppercase">Shipping</dt>
        {atCheckout ? (
          <dd className={shippingFee ? "" : "font-bold text-red"}>{shippingFee ? formatPrice(shippingFee) : "Free"}</dd>
        ) : (
          <dd className="text-muted">Set at checkout</dd>
        )}
      </div>
      {atCheckout && total !== null && (
        <div className="flex justify-between border-t-[2.5px] border-ink pt-2 text-base">
          <dt className="font-bold uppercase">To pay</dt>
          <dd className="font-bold">{formatPrice(total + (shippingFee ?? 0))}</dd>
        </div>
      )}
      <p className="pt-1 font-sans text-xs text-muted">Prices include GST.</p>
    </dl>
  );
}

export function EmptyBag({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="rounded-2xl border-[3px] border-dashed border-ink/40 p-6 text-center">
      <p className="font-display text-3xl uppercase">Bag&apos;s empty.</p>
      <p className="mt-2 text-sm">Nothing heavy in here yet.</p>
      <Link
        href="/shop"
        onClick={onNavigate}
        className="mt-4 inline-flex min-h-11 items-center rounded-[12px] border-[3px] border-ink bg-red px-4 text-sm font-bold text-white uppercase shadow-hard-sm"
      >
        Shop hoodies →
      </Link>
    </div>
  );
}

/** Light backing behind photos of dark hoodies so they don't vanish into the thumbnail. */
function thumbBg(l: { design: Parameters<typeof findPhoto>[0]; version: "a" | "b"; colour: string }) {
  const photo = !!findPhoto(l.design, "front", l.version, l.colour);
  return stageTone(l.design, l.colour, photo) === "light" ? "bg-[#e6dfd1]" : "bg-ink";
}
