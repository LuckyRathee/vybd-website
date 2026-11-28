"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { useBag } from "@/components/bag-provider";
import { HoodieArt } from "@/components/hoodie-art";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Stage } from "@/components/stage";
import { Button } from "@/components/ui";
import { formatPrice, garmentTypeLabel } from "@/lib/format";
import { SIZES, type Design, type Size, type VersionKey } from "@/lib/types";

function available(design: Design, version: VersionKey, size: Size) {
  return design.stock === null || design.stock[version][size] > 0;
}

/**
 * Gallery, version picker, size picker and the add button for one design.
 * Adding is enabled once the design has a price (docs/12, Q12).
 */
export function ProductBuy({ design }: { design: Design }) {
  const [version, setVersion] = useState<VersionKey>("a");
  const [size, setSize] = useState<Size | null>(null);
  const current = design.versions.find((v) => v.key === version)!;
  const priced = design.price !== null;

  const { add, addMany, setOpen } = useBag();
  const other = design.versions.find((v) => v.key !== version)!;
  const [otherSize, setOtherSize] = useState<Size | null>(null);

  function addOther() {
    if (!priced || !otherSize) return;
    add({ slug: design.slug, version: other.key, size: otherSize });
    setOpen(true);
  }

  function addBoth() {
    if (!priced || !size || !otherSize) return;
    addMany([
      { slug: design.slug, version, size },
      { slug: design.slug, version: other.key, size: otherSize },
    ]);
    setOpen(true);
  }

  function addToBag() {
    if (!priced || !size) return;
    add({ slug: design.slug, version, size });
    setOpen(true);
  }

  // Photos for the chosen version: its front first, then shared shots (back, on-model, detail, connector).
  const gallery = useMemo(() => {
    const front = findPhoto(design, "front", version);
    const extra = design.images.filter(
      (i) => i.slot !== "front" && i.slot !== "side_by_side" && (i.version === null || i.version === version),
    );
    return front ? [front, ...extra] : extra.length ? extra : [];
  }, [design, version]);
  const [active, setActive] = useState(0);
  const activeIndex = Math.min(active, Math.max(gallery.length - 1, 0));
  const shown = findPhoto(design, "front", version) ? gallery[activeIndex] : null;

  function pickVersion(key: VersionKey) {
    setVersion(key);
    setActive(0);
    setOtherSize(null);
    if (size && !available(design, key, size)) setSize(null);
  }

  const meta = [design.garmentType && garmentTypeLabel[design.garmentType], "350 GSM", design.colour.name]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:gap-10">
      {/* Gallery */}
      <div className="-mx-4 md:sticky md:top-28 md:mx-0 md:self-start">
        <Stage
          glow={current.artworkHex}
          word={design.name.split(" ")[0]}
          className="flex aspect-square items-center justify-center border-b-[3px] border-ink md:aspect-[4/5] md:rounded-3xl md:border-[3px] md:shadow-hard-lg"
        >
          {shown ? (
            <Image
              key={shown.id}
              src={shown.url}
              alt={shown.alt}
              fill
              priority
              sizes="(min-width: 768px) 560px, 100vw"
              className="animate-fade object-cover"
            />
          ) : (
            <HoodieArt
              key={version}
              design={design}
              version={version}
              className="w-[62%] animate-fade drop-shadow-[0_20px_34px_rgba(0,0,0,0.6)]"
            />
          )}
          <span className="absolute top-4 left-4 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
            {current.label}
          </span>
        </Stage>
        {gallery.length > 1 && (
          <ul className="flex gap-2 overflow-x-auto px-4 pt-3 md:px-0" aria-label="More photos">
            {gallery.map((img, i) => (
              <li key={img.id}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={i === activeIndex}
                  aria-label={img.alt}
                  className={`relative block size-16 overflow-hidden rounded-lg border-[2.5px] border-ink bg-ink ${i === activeIndex ? "shadow-hard-red" : ""}`}
                >
                  <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Buy area */}
      <div className="pb-28 md:pb-0">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(52px,14vw,88px)] leading-[0.88] tracking-[0.005em] uppercase">
              {design.name}
            </h1>
            <p className="mt-2 font-mono text-xs text-muted uppercase">{meta}</p>
          </div>
          <p className="font-mono text-base font-bold whitespace-nowrap md:text-lg">
            {formatPrice(design.price)}
          </p>
        </div>

        <fieldset className="mt-6">
          <legend className="font-mono text-[11px] font-bold uppercase">Version</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {design.versions.map((v) => {
              const on = v.key === version;
              return (
                <button
                  key={v.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickVersion(v.key)}
                  className={`flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-white p-1.5 pr-3 text-left text-sm font-bold transition-shadow ${on ? "shadow-hard-red" : "hover:shadow-hard-sm"}`}
                >
                  <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-ink">
                    <ProductVisual design={design} version={v.key} sizes="56px" artClassName="w-11" />
                  </span>
                  {v.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <div className="flex items-baseline justify-between">
            <legend className="font-mono text-[11px] font-bold uppercase">Size</legend>
            <span className="font-marker text-sm text-red -rotate-2">runs big, by design</span>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {SIZES.map((s) => {
              const ok = available(design, version, s);
              const on = s === size;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={!ok}
                  aria-pressed={on}
                  aria-label={ok ? `Size ${s}` : `Size ${s}, sold out`}
                  onClick={() => setSize(s)}
                  className={`h-12 rounded-[11px] border-[3px] border-ink text-sm font-bold transition-shadow ${on ? "bg-ink text-white shadow-hard-red" : "bg-white hover:shadow-hard-sm"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-35`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-5 text-sm leading-relaxed">{design.description}</p>

        {/* The other version, in its own size */}
        <section aria-labelledby="other-title" className="mt-6 rounded-2xl border-[3px] border-dashed border-ink bg-white p-3.5">
          <div className="flex items-center gap-3">
            <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink">
              <ProductVisual design={design} version={other.key} sizes="64px" artClassName="w-12" />
            </span>
            <div className="min-w-0">
              <h2 id="other-title" className="font-display text-xl leading-none uppercase">
                Add {other.label}
              </h2>
              <p className="mt-1 text-xs leading-snug text-muted">
                The other version. Its artwork lines up with this one when worn side by side.
              </p>
            </div>
          </div>

          <fieldset className="mt-3">
            <legend className="sr-only">Size for {other.label}</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {SIZES.map((s) => {
                const ok = available(design, other.key, s);
                const on = s === otherSize;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={!ok}
                    aria-pressed={on}
                    aria-label={ok ? `${other.label} size ${s}` : `${other.label} size ${s}, sold out`}
                    onClick={() => setOtherSize(on ? null : s)}
                    className={`h-10 rounded-[10px] border-[2.5px] border-ink text-xs font-bold ${on ? "bg-ink text-white shadow-hard-red" : "bg-white hover:shadow-hard-sm"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-35`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!priced || !otherSize}
              onClick={addOther}
              className="inline-flex min-h-10 items-center rounded-[11px] border-[2.5px] border-ink bg-white px-3 text-xs font-bold uppercase shadow-hard-sm disabled:opacity-40 disabled:shadow-none"
            >
              {otherSize ? `Add ${other.label}, ${otherSize}` : `Pick a size for ${other.label}`}
            </button>
            <button
              type="button"
              disabled={!priced || !size || !otherSize}
              onClick={addBoth}
              className="inline-flex min-h-10 items-center rounded-[11px] border-[2.5px] border-ink bg-red px-3 text-xs font-bold text-white uppercase shadow-hard-sm disabled:opacity-40 disabled:shadow-none"
            >
              Add both
              {priced && design.price !== null ? ` · ${formatPrice(design.price * 2)}` : ""}
            </button>
          </div>
          {priced && (!size || !otherSize) && (
            <p className="mt-2 text-[11px] text-muted">
              To add both, pick a size for {current.label} above and for {other.label} here.
            </p>
          )}
        </section>

        {/* Buy bar: sticky on phones, inline on larger screens */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-ink bg-paper px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:static md:mt-7 md:border-0 md:bg-transparent md:p-0">
          <div className="flex items-center justify-between gap-4">
            <div className="md:hidden">
              <p className="font-mono text-base leading-none font-bold">{formatPrice(design.price)}</p>
              <p className="mt-1 text-xs font-medium text-muted">
                {current.label}
                {size ? ` · Size ${size}` : " · Pick a size"}
              </p>
            </div>
            <Button
              disabled={!priced || !size}
              onClick={addToBag}
              className="md:w-full"
              title={priced ? undefined : "Price not set yet"}
            >
              {priced ? (size ? "Add to bag →" : "Pick a size") : "Coming soon"}
            </Button>
          </div>
        </div>

        <p className="mt-4 hidden text-xs font-medium text-muted md:block">
          <Link href="/shop" className="underline underline-offset-2">Back to all hoodies</Link>
        </p>
      </div>
    </div>
  );
}
