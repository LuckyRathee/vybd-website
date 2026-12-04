"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useBag } from "@/components/bag-provider";
import { HoodieArt } from "@/components/hoodie-art";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Stage } from "@/components/stage";
import { Button } from "@/components/ui";
import { isAvailable, isLightHex, stageTone } from "@/lib/design-helpers";
import { formatPrice, garmentTypeLabel } from "@/lib/format";
import { pairPrice, pairSaving } from "@/lib/pricing";
import { SIZES, type Design, type Size, type VersionKey } from "@/lib/types";

/**
 * Gallery and buying controls for one design: colour (when there is more than
 * one), version (for paired designs), size, and the add buttons.
 */
export function ProductBuy({ design }: { design: Design }) {
  // A link (e.g. from the rack) can preselect a colour and version.
  const params = useSearchParams();
  const wantColour = params.get("colour");
  const [colour, setColour] = useState(
    design.colours.some((c) => c.name === wantColour) ? (wantColour as string) : design.colour.name,
  );
  const [version, setVersion] = useState<VersionKey>(design.hasVersions && params.get("version") === "b" ? "b" : "a");
  const [size, setSize] = useState<Size | null>(null);
  const [otherSize, setOtherSize] = useState<Size | null>(null);
  const [active, setActive] = useState(0);

  const current = design.versions.find((v) => v.key === version)!;
  const other = design.versions.find((v) => v.key !== version)!;
  const priced = design.price !== null;
  const { add, addMany, setOpen } = useBag();
  const ok = (v: VersionKey, s: Size) => isAvailable(design, colour, v, s);

  function addToBag() {
    if (!priced || !size) return;
    add({ slug: design.slug, colour, version, size });
    setOpen(true);
  }

  function addOther() {
    if (!priced || !otherSize) return;
    add({ slug: design.slug, colour, version: other.key, size: otherSize });
    setOpen(true);
  }

  function addBoth() {
    if (!priced || !size || !otherSize) return;
    addMany([
      { slug: design.slug, colour, version, size },
      { slug: design.slug, colour, version: other.key, size: otherSize },
    ]);
    setOpen(true);
  }

  // Photos for the chosen colour and version: its front first, then shared shots.
  const front = findPhoto(design, "front", version, colour);
  const gallery = useMemo(() => {
    const extra = design.images.filter(
      (i) =>
        i.slot !== "front" &&
        i.slot !== "side_by_side" &&
        i.slot !== "cutout" &&
        (i.version === null || i.version === version) &&
        (i.colour === null || i.colour === colour),
    );
    return front ? [front, ...extra] : [];
  }, [design, version, colour, front]);
  const activeIndex = Math.min(active, Math.max(gallery.length - 1, 0));
  const shown = front ? gallery[activeIndex] : null;
  const tone = stageTone(design, colour, !!shown);
  const thumbBg = tone === "light" ? "bg-[#e6dfd1]" : "bg-ink";

  function pickVersion(key: VersionKey) {
    setVersion(key);
    setActive(0);
    setOtherSize(null);
    if (size && !isAvailable(design, colour, key, size)) setSize(null);
  }

  function pickColour(name: string) {
    setColour(name);
    setActive(0);
    if (size && !isAvailable(design, name, version, size)) setSize(null);
    if (otherSize && !isAvailable(design, name, other.key, otherSize)) setOtherSize(null);
  }

  const meta = [design.garmentType && garmentTypeLabel[design.garmentType], "350 GSM", design.colours.length === 1 ? colour : null]
    .filter(Boolean)
    .join(" · ");
  const choice = [design.hasVersions ? current.label : null, design.colours.length > 1 ? colour : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:gap-10">
      {/* Gallery */}
      <div className="-mx-4 md:sticky md:top-28 md:mx-0 md:self-start">
        <Stage
          glow={current.artworkHex}
          word={design.name.split(" ")[0]}
          tone={tone}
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
              className="animate-fade object-contain p-[6%]"
            />
          ) : (
            <HoodieArt
              key={`${version}-${colour}`}
              design={design}
              version={version}
              colour={colour}
              className="w-[62%] animate-fade drop-shadow-[0_20px_34px_rgba(0,0,0,0.6)]"
            />
          )}
          {choice && (
            <span className="absolute top-4 left-4 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
              {choice}
            </span>
          )}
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
                  className={`relative block size-16 overflow-hidden rounded-lg border-[2.5px] border-ink ${thumbBg} ${i === activeIndex ? "shadow-hard-red" : ""}`}
                >
                  <Image src={img.url} alt="" fill sizes="64px" className="object-contain p-1" />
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
          <p className="font-mono text-base font-bold whitespace-nowrap md:text-lg">{formatPrice(design.price)}</p>
        </div>

        {design.colours.length > 1 && (
          <fieldset className="mt-6">
            <legend className="font-mono text-[11px] font-bold uppercase">
              Colour · <span className="text-muted">{colour}</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {design.colours.map((c) => {
                const on = c.name === colour;
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={on}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => pickColour(c.name)}
                    className={`flex items-center gap-2 rounded-full border-[3px] border-ink bg-white py-1 pr-3.5 pl-1 text-sm font-bold ${on ? "shadow-hard-red" : "hover:shadow-hard-sm"}`}
                  >
                    <span
                      className={`size-7 rounded-full border-[2.5px] ${isLightHex(c.hex) ? "border-ink" : "border-ink/60"}`}
                      style={{ background: c.hex }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {design.hasVersions && (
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
                    <span className={`relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] ${thumbBg}`}>
                      <ProductVisual design={design} version={v.key} colour={colour} sizes="56px" artClassName="w-11" />
                    </span>
                    {v.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-6">
          <div className="flex items-baseline justify-between">
            <legend className="font-mono text-[11px] font-bold uppercase">Size</legend>
            <span className="-rotate-2 font-marker text-sm text-red">runs big, by design</span>
          </div>
          <SizeRow
            selected={size}
            onPick={setSize}
            isOk={(s) => ok(version, s)}
            labelFor={(s) => `Size ${s}`}
            className="mt-2 gap-2"
            chipClass="h-12 rounded-[11px] border-[3px] text-sm"
          />
        </fieldset>

        <p className="mt-5 text-sm leading-relaxed">{design.description}</p>

        {/* Paired designs: the other version, in its own size */}
        {design.hasVersions && (
          <section aria-labelledby="other-title" className="mt-6 rounded-2xl border-[3px] border-dashed border-ink bg-white p-3.5">
            <div className="flex items-center gap-3">
              <span className={`relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl ${thumbBg}`}>
                <ProductVisual design={design} version={other.key} colour={colour} sizes="64px" artClassName="w-12" />
              </span>
              <div className="min-w-0">
                <h2 id="other-title" className="font-display text-xl leading-none uppercase">
                  Add {other.label}
                </h2>
                <p className="mt-1 text-xs leading-snug text-muted">
                  The other version. Its artwork lines up with this one when worn side by side.
                </p>
                {pairSaving(design) > 0 && (
                  <p className="mt-1 font-mono text-[11px] font-bold text-red uppercase">
                    Both for {formatPrice(pairPrice(design))} · save {formatPrice(pairSaving(design))}
                  </p>
                )}
              </div>
            </div>
            <SizeRow
              selected={otherSize}
              onPick={(s) => setOtherSize(s === otherSize ? null : s)}
              isOk={(s) => ok(other.key, s)}
              labelFor={(s) => `${other.label} size ${s}`}
              className="mt-3 gap-1.5"
              chipClass="h-10 rounded-[10px] border-[2.5px] text-xs"
            />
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
                {pairPrice(design) !== null ? ` · ${formatPrice(pairPrice(design))}` : ""}
              </button>
            </div>
            {priced && (!size || !otherSize) && (
              <p className="mt-2 text-[11px] text-muted">
                To add both, pick a size for {current.label} above and for {other.label} here.
              </p>
            )}
          </section>
        )}

        {/* Buy bar: sticky on phones, inline on larger screens */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-ink bg-paper px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:static md:mt-7 md:border-0 md:bg-transparent md:p-0">
          <div className="flex items-center justify-between gap-4">
            <div className="md:hidden">
              <p className="font-mono text-base leading-none font-bold">{formatPrice(design.price)}</p>
              <p className="mt-1 text-xs font-medium text-muted">
                {[choice, size ? `Size ${size}` : "Pick a size"].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Button disabled={!priced || !size} onClick={addToBag} className="md:w-full" title={priced ? undefined : "Price not set yet"}>
              {priced ? (size ? "Add to bag →" : "Pick a size") : "Coming soon"}
            </Button>
          </div>
        </div>

        <p className="mt-4 hidden text-xs font-medium text-muted md:block">
          <Link href="/shop" className="underline underline-offset-2">
            Back to all hoodies
          </Link>
        </p>
      </div>
    </div>
  );
}

function SizeRow({
  selected,
  onPick,
  isOk,
  labelFor,
  className,
  chipClass,
}: {
  selected: Size | null;
  onPick: (s: Size) => void;
  isOk: (s: Size) => boolean;
  labelFor: (s: Size) => string;
  className: string;
  chipClass: string;
}) {
  return (
    <div className={`grid grid-cols-5 ${className}`}>
      {SIZES.map((s) => {
        const okay = isOk(s);
        const on = s === selected;
        return (
          <button
            key={s}
            type="button"
            disabled={!okay}
            aria-pressed={on}
            aria-label={okay ? labelFor(s) : `${labelFor(s)}, sold out`}
            onClick={() => onPick(s)}
            className={`border-ink font-bold transition-shadow ${chipClass} ${on ? "bg-ink text-white shadow-hard-red" : "bg-white hover:shadow-hard-sm"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-35`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}
