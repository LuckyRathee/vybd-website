import Link from "next/link";
import { Price } from "@/components/price";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Stage } from "@/components/stage";
import { stageTone } from "@/lib/design-helpers";
import { Sticker } from "@/components/ui";
import { isSoldOut } from "@/lib/catalogue";
import { formatPrice, garmentTypeLabel } from "@/lib/format";
import { pairPrice } from "@/lib/pricing";
import type { Design } from "@/lib/types";

export function ProductCard({ design, tilt = 0 }: { design: Design; tilt?: number }) {
  const soldOut = isSoldOut(design);
  return (
    <Link
      href={`/product/${design.slug}`}
      style={{ transform: `rotate(${tilt}deg)` }}
      className="tilt group relative block overflow-hidden rounded-2xl border-[3px] border-ink bg-white shadow-hard"
    >
      <Stage
        glow={design.versions[0].artworkHex}
        tone={stageTone(design, undefined, !!findPhoto(design))}
        className="flex aspect-[4/5] items-center justify-center border-b-[3px] border-ink"
      >
        <ProductVisual
          design={design}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
          artClassName="w-[68%] drop-shadow-[0_16px_26px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.05] group-hover:-rotate-2"
        />
        {design.garmentType && (
          <span className="absolute top-3 left-3 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[0.6875rem] font-bold uppercase">
            {garmentTypeLabel[design.garmentType]}
          </span>
        )}
        {soldOut && (
          <Sticker tone="red" rotate={6} className="absolute top-3 right-3">
            Sold out
          </Sticker>
        )}
      </Stage>
      <div className="flex items-end justify-between gap-3 px-4 pt-3 pb-4">
        <div>
          <h3 className="font-display text-[1.875rem] leading-[0.9] tracking-[0.005em] uppercase">
            {design.name}
          </h3>
          <p className="mt-1.5 font-mono text-[0.6875rem] text-muted uppercase">
            {[
              design.colours.length > 1 ? `${design.colours.length} colours` : design.colour.name,
              design.hasVersions ? "2 artwork versions" : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <p className="font-mono text-sm font-bold whitespace-nowrap">
          <Price design={design} className="justify-end" />
          {pairPrice(design) !== null && (
            <span className="block text-[0.625rem] font-bold text-red">pair {formatPrice(pairPrice(design))}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
