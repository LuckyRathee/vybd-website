import { formatPrice } from "@/lib/format";
import type { Design } from "@/lib/types";

/** Percent off when the design has a higher original price, else null. */
export function percentOff(design: Pick<Design, "price" | "compareAtPrice">): number | null {
  const { price, compareAtPrice } = design;
  if (price === null || !compareAtPrice || compareAtPrice <= price) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/** "₹2,999 ₹2,499 17% off" with the original crossed out, or just the price. */
export function Price({
  design,
  showOff = false,
  className = "",
}: {
  design: Pick<Design, "price" | "compareAtPrice">;
  showOff?: boolean;
  className?: string;
}) {
  const off = percentOff(design);
  if (off === null) return <span className={className}>{formatPrice(design.price)}</span>;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-1.5 ${className}`}>
      <s className="font-normal opacity-60" aria-label={`Was ${formatPrice(design.compareAtPrice)}`}>
        {formatPrice(design.compareAtPrice)}
      </s>
      <span aria-label={`now ${formatPrice(design.price)}`}>{formatPrice(design.price)}</span>
      {showOff && <span className="text-[0.75em] text-red uppercase">{off}% off</span>}
    </span>
  );
}

/** Plain text for labels: "₹2,499 (was ₹2,999)". */
export function priceText(design: Pick<Design, "price" | "compareAtPrice">): string {
  return percentOff(design) === null
    ? formatPrice(design.price)
    : `${formatPrice(design.price)} (was ${formatPrice(design.compareAtPrice)})`;
}
