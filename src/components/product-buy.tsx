"use client";

import { Price } from "@/components/price";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type CSSProperties } from "react";
import { useBag } from "@/components/bag-provider";
import { HoodieArt } from "@/components/hoodie-art";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Button } from "@/components/ui";
import { MAX_BAG_LINES } from "@/lib/bag";
import { isAvailable } from "@/lib/design-helpers";
import { themeFor } from "@/lib/design-theme";
import { themeVars } from "@/lib/palette";
import { fitTitle, formatPrice, garmentTypeLabel } from "@/lib/format";
import { pairPrice, pairSaving } from "@/lib/pricing";
import { type Design, type Size, type VersionKey } from "@/lib/types";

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
  const { addMany, setOpen } = useBag();
  const [bagFull, setBagFull] = useState(false);

  /** Adds to the bag and opens it, or says the bag is full. */
  function put(items: Parameters<typeof addMany>[0]) {
    const added = addMany(items);
    setBagFull(!added);
    if (added) setOpen(true);
  }
  const ok = (v: VersionKey, s: Size) => isAvailable(design, colour, v, s);

  function addToBag() {
    if (!priced || !size) return;
    put([{ slug: design.slug, colour, version, size }]);
  }

  function addOther() {
    if (!priced || !otherSize) return;
    put([{ slug: design.slug, colour, version: other.key, size: otherSize }]);
  }

  function addBoth() {
    if (!priced || !size || !otherSize) return;
    put([
      { slug: design.slug, colour, version, size },
      { slug: design.slug, colour, version: other.key, size: otherSize },
    ]);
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

  const meta = [
    design.garmentType && garmentTypeLabel[design.garmentType],
    "350 GSM",
    design.colours.length === 1 ? colour : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const choice = [design.hasVersions ? current.label : null, design.colours.length > 1 ? colour : null]
    .filter(Boolean)
    .join(" · ");

  // Page colours come from this version's photo (or its drawn artwork until photos exist).
  const theme = themeFor(design, version, colour);
  const backdrop = (["a", "b"] as const)
    .filter((v) => v === "a" || design.hasVersions)
    .map((v) => findPhoto(design, "cutout", v, colour) ?? findPhoto(design, "front", v, colour))
    .filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <section
      className="themed relative isolate overflow-hidden"
      style={themeVars(theme) as CSSProperties}
      aria-label={`${design.name}${choice ? `, ${choice}` : ""}`}
    >
      {/* Backdrop: colour lights and the hoodies themselves, huge and blurred */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="glow-blob top-[-10%] left-[-10%] size-[60vw] max-w-[45rem]"
          style={{ background: "var(--t-glow1)" }}
        />
        <div
          className="glow-blob right-[-12%] bottom-[-15%] size-[55vw] max-w-[42.5rem]"
          style={{ background: "var(--t-glow2)", animationDelay: "-8s" }}
        />
        {backdrop.map((p, i) => (
          <div
            key={p.id}
            className={`absolute top-[-6%] h-[115%] w-[60%] ${i === 0 ? "left-[-14%]" : "right-[-14%]"} ${backdrop.length === 1 ? "left-[10%] w-[80%]" : ""}`}
          >
            <Image
              src={p.url}
              alt=""
              fill
              sizes="40vw"
              className="object-contain opacity-45 blur-[38px] saturate-150"
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgb(0_0_0/0.45))]" />
      </div>

      <div className="mx-auto grid max-w-[105rem] grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-4 pb-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-10 md:px-6 xl:px-10 md:pt-10 md:pb-16">
        {/* Gallery */}
        <div className="md:sticky md:top-28 md:self-start">
          <div className="relative flex aspect-square items-center justify-center md:aspect-[4/5]">
            {shown ? (
              <Image
                key={shown.id}
                src={shown.url}
                alt={shown.alt}
                fill
                priority
                sizes="(min-width: 768px) 560px, 100vw"
                className="animate-fade object-contain p-[4%] drop-shadow-[0_30px_50px_rgba(0,0,0,0.55)]"
              />
            ) : (
              <HoodieArt
                key={`${version}-${colour}`}
                design={design}
                version={version}
                colour={colour}
                className="w-[70%] animate-fade drop-shadow-[0_20px_34px_rgba(0,0,0,0.6)]"
              />
            )}
            {choice && (
              <span className="glass absolute top-2 left-2 rounded-full px-3 py-1 font-mono text-[0.6875rem] font-bold uppercase">
                {choice}
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto pt-3" aria-label="More photos">
              {gallery.map((img, i) => (
                <li key={img.id}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-pressed={i === activeIndex}
                    aria-label={img.alt}
                    className={`glass relative block size-16 overflow-hidden rounded-xl ${i === activeIndex ? "outline-2 outline-offset-2 outline-[var(--t-accent)]" : ""}`}
                  >
                    <Image src={img.url} alt="" fill sizes="64px" className="object-contain p-1" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Buy area: a frosted glass panel */}
        <div className="glass min-w-0 rounded-[28px] p-5 pb-28 md:self-start md:p-8 md:pb-8">
          <div className="@container">
            <h1
              className="font-display leading-[0.9] tracking-[-0.01em] uppercase"
              style={{ fontSize: fitTitle(design.name, 84) }}
            >
              {design.name}
            </h1>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <p className="font-mono text-xs text-paper/70 uppercase">{meta}</p>
              <p className="font-mono text-base font-bold whitespace-nowrap md:text-lg">
                <Price design={design} showOff />
              </p>
            </div>
          </div>

          {design.colours.length > 1 && (
            <fieldset className="mt-6">
              <legend className="font-mono text-[0.6875rem] font-bold uppercase">
                Colour · <span className="text-paper/70">{colour}</span>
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
                      className={`flex items-center gap-2 rounded-full border-2 py-1 pr-3.5 pl-1 text-sm font-bold transition-colors ${on ? "border-paper bg-paper text-ink" : "border-white/30 bg-white/5 hover:bg-white/15"}`}
                    >
                      <span className="size-7 rounded-full border-2 border-white/60" style={{ background: c.hex }} />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {design.hasVersions && (
            <fieldset className="mt-6">
              <legend className="font-mono text-[0.6875rem] font-bold uppercase">Version</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {design.versions.map((v) => {
                  const on = v.key === version;
                  const vt = themeFor(design, v.key, colour);
                  return (
                    <button
                      key={v.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickVersion(v.key)}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-1.5 pr-3 text-left text-sm font-bold transition-colors ${on ? "border-paper bg-white/20" : "border-white/25 bg-white/5 hover:bg-white/12"}`}
                    >
                      <span
                        className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px]"
                        style={{ background: `radial-gradient(circle at 50% 45%, ${vt.glow1}99, ${vt.bg} 75%)` }}
                      >
                        <ProductVisual
                          design={design}
                          version={v.key}
                          colour={colour}
                          sizes="56px"
                          artClassName="w-11"
                        />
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
              <legend className="font-mono text-[0.6875rem] font-bold uppercase">Size</legend>
              <span className="-rotate-2 font-marker text-sm text-[var(--t-accent)]">runs big, by design</span>
            </div>
            <SizeRow
              sizes={design.sizes}
              selected={size}
              onPick={setSize}
              isOk={(s) => ok(version, s)}
              labelFor={(s) => `Size ${s}`}
              className="mt-2 gap-2"
              chipClass="h-12 rounded-[11px] border-2 text-sm"
            />
          </fieldset>

          <p className="mt-5 text-sm leading-relaxed text-paper/85">{design.description}</p>

          {/* Paired designs: the other version, in its own size */}
          {design.hasVersions && (
            <section
              aria-labelledby="other-title"
              className="mt-6 rounded-2xl border-2 border-dashed border-white/35 bg-black/15 p-3.5"
            >
              <div className="flex items-center gap-3">
                <span
                  className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${themeFor(design, other.key, colour).glow1}99, transparent 75%)`,
                  }}
                >
                  <ProductVisual design={design} version={other.key} colour={colour} sizes="64px" artClassName="w-12" />
                </span>
                <div className="min-w-0">
                  <h2 id="other-title" className="font-display text-xl leading-none uppercase">
                    Add {other.label}
                  </h2>
                  <p className="mt-1 text-xs leading-snug text-paper/70">
                    The other version. Its artwork lines up with this one when worn side by side.
                  </p>
                  {pairSaving(design) > 0 && (
                    <p className="mt-1 font-mono text-[0.6875rem] font-bold text-[var(--t-accent)] uppercase">
                      Both for {formatPrice(pairPrice(design))} · save {formatPrice(pairSaving(design))}
                    </p>
                  )}
                </div>
              </div>
              <SizeRow
                sizes={design.sizes}
                selected={otherSize}
                onPick={(s) => setOtherSize(s === otherSize ? null : s)}
                isOk={(s) => ok(other.key, s)}
                labelFor={(s) => `${other.label} size ${s}`}
                className="mt-3 gap-1.5"
                chipClass="h-10 rounded-[10px] border-2 text-xs"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!priced || !otherSize}
                  onClick={addOther}
                  className="inline-flex min-h-10 items-center rounded-[11px] border-2 border-white/40 bg-white/10 px-3 text-xs font-bold uppercase hover:bg-white/20 disabled:opacity-40"
                >
                  {otherSize ? `Add ${other.label}, ${otherSize}` : `Pick a size for ${other.label}`}
                </button>
                <button
                  type="button"
                  disabled={!priced || !size || !otherSize}
                  onClick={addBoth}
                  className="inline-flex min-h-10 items-center rounded-[11px] border-2 border-paper bg-red px-3 text-xs font-bold text-white uppercase disabled:opacity-40"
                >
                  Add both
                  {pairPrice(design) !== null ? ` · ${formatPrice(pairPrice(design))}` : ""}
                </button>
              </div>
              {priced && (!size || !otherSize) && (
                <p className="mt-2 text-[0.6875rem] text-paper/70">
                  To add both, pick a size for {current.label} above and for {other.label} here.
                </p>
              )}
            </section>
          )}

          {/* Buy bar: sticky on phones, inline on larger screens */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-white/20 bg-[var(--t-bg)] px-4 text-paper pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:static md:mt-7 md:border-0 md:bg-transparent md:p-0">
            <div className="flex items-center justify-between gap-4">
              <div className="md:hidden">
                <p className="font-mono text-base leading-none font-bold">
                  <Price design={design} />
                </p>
                <p className="mt-1 text-xs font-medium text-paper/70">
                  {[choice, size ? `Size ${size}` : "Pick a size"].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Button
                disabled={!priced || !size}
                onClick={addToBag}
                className="border-paper shadow-none md:w-full"
                title={priced ? undefined : "Price not set yet"}
              >
                {priced ? (size ? "Add to bag →" : "Pick a size") : "Coming soon"}
              </Button>
            </div>
            {bagFull && (
              <p role="alert" className="mt-3 text-sm font-bold">
                Your bag is full ({MAX_BAG_LINES} different items). Check out or remove something to add more.
              </p>
            )}
          </div>

          <p className="mt-4 hidden text-xs font-medium text-paper/70 md:block">
            <Link href="/shop" className="underline underline-offset-2">
              Back to all hoodies
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function SizeRow({
  sizes,
  selected,
  onPick,
  isOk,
  labelFor,
  className,
  chipClass,
}: {
  sizes: Size[];
  selected: Size | null;
  onPick: (s: Size) => void;
  isOk: (s: Size) => boolean;
  labelFor: (s: Size) => string;
  className: string;
  chipClass: string;
}) {
  return (
    <div className={`grid ${sizes.length <= 5 ? "grid-cols-5" : sizes.length <= 6 ? "grid-cols-6" : "grid-cols-5"} ${className}`}>
      {sizes.map((s) => {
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
            className={`font-bold transition-colors ${chipClass} ${on ? "border-paper bg-paper text-ink shadow-[3px_3px_0_var(--t-accent)]" : "border-white/30 bg-white/5 hover:bg-white/15"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-35`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}
