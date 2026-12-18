import Link from "next/link";
import { Price } from "@/components/price";
import type { CSSProperties } from "react";
import { Scribble, SpinBadge } from "@/components/funky";
import { ThemedHero } from "@/components/themed-hero";
import { blendThemes, heroThemes, themeFor } from "@/lib/design-theme";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { SpecTiles } from "@/components/spec-tiles";
import { Stage } from "@/components/stage";
import { ButtonLink, Chip, SectionTitle, Ticker } from "@/components/ui";
import { getDesigns } from "@/lib/catalogue";
import { pairInStock, stageTone } from "@/lib/design-helpers";
import { pairPrice } from "@/lib/pricing";
import { rackItems } from "@/lib/rack";
import { fitTitle, formatPrice, garmentTypeLabel } from "@/lib/format";

const accent = (hex: string) => ({ "--accent": hex }) as CSSProperties;
/** Stagger delay for the hero intro. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default async function HomePage() {
  const designs = await getDesigns();
  const rack = rackItems(designs);
  const lights = heroThemes(designs);
  // Advertise only a pair price a shopper can actually buy today; none on offer, no amount.
  const pairPrices = designs
    .filter(pairInStock)
    .map((d) => pairPrice(d))
    .filter((n): n is number => n !== null);
  const pairsFrom = pairPrices.length ? Math.min(...pairPrices) : null;

  return (
    <>
      {/* Hero: headline, then the rack, in the colours of the whole line-up */}
      <ThemedHero
        mixed={blendThemes(lights)}
        rack={rack}
        rackThemes={rack.map((r) => themeFor(r.design, r.version, r.colour))}
        badge={
          <SpinBadge
            text="350 GSM • HEAVYWEIGHT • DROP 01 • "
            center="01"
            size={96}
            className="wiggle absolute top-0 right-0 z-[60] hidden md:block"
          />
        }
      >
        <div className="grid gap-6 md:grid-cols-[1.25fr_1fr] md:items-end md:gap-12">
          <div>
            <span className="intro-up text-ink" style={d(0)}>
              <Chip>Drop 01 · Winter &apos;26</Chip>
            </span>
            <h1
              className="mix mt-4 font-display text-[clamp(4.5rem,19vw,9.375rem)] leading-[0.84] tracking-[-0.02em] uppercase"
              style={{ "--accent": "var(--t-accent)" } as CSSProperties}
            >
              <span className="intro-rise" style={d(80)}>
                Worn
              </span>
              <br />
              <em className="intro-swing ml-[0.04em]" style={d(380)}>
                loud
              </em>
              <span className="intro-pop text-red" style={d(760)}>
                .
              </span>
            </h1>
          </div>
          <div className="md:pb-3">
            <div className="flex items-center gap-3">
              <span className="intro-stamp" style={d(560)}>
                <span className="wiggle inline-block -rotate-2 border-[3px] border-ink bg-red px-3 pt-1.5 pb-1 font-display text-[clamp(1.875rem,7vw,2.875rem)] leading-none text-white shadow-[4px_4px_0_var(--color-ink)]">
                  350 GSM
                </span>
              </span>
              <span className="intro-up" style={d(900)}>
                <Scribble rotate={-8} tone="paper" className="text-[1.1875rem] md:text-2xl">
                  heavy on
                  <br />
                  purpose
                </Scribble>
              </span>
            </div>
            <p
              style={d(650)}
              className="intro-up mt-6 max-w-md font-mono text-[0.8125rem] leading-relaxed font-bold tracking-[0.04em] uppercase md:text-sm"
            >
              Heavyweight hoodies with art that doesn&apos;t whisper.
            </p>
            <div style={d(780)} className="intro-up mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/shop">Shop the drop →</ButtonLink>
              <ButtonLink href="#rack" variant="secondary" data-go-rack>
                See the rack
              </ButtonLink>
            </div>
          </div>
        </div>
      </ThemedHero>

      {/* Two tickers crossing in opposite directions */}
      <div className="relative mt-4 overflow-x-clip py-12 md:mt-16">
        <Ticker
          tone="red"
          reverse
          className="absolute inset-x-[-3%] top-1/2 -translate-y-1/2 rotate-[3.5deg]"
          items={["Pair it up", "two versions", ...(pairsFrom ? [`pairs from ${formatPrice(pairsFrom)}`] : []), "made to match", "one each", "side by side"]}
        />
        <Ticker
          className="relative -rotate-2"
          items={["350 GSM", "heavy on purpose", "Relaxed oversized", "drop 01", "Sizes S to XXL", "zip & pullover"]}
        />
      </div>

      {/* Designs */}
      <section className="mx-auto max-w-[105rem] px-4 pt-16 md:px-6 xl:px-10" aria-labelledby="designs-title">
        <div className="reveal flex items-end justify-between gap-4">
          <SectionTitle>
            <span id="designs-title">
              The <em>drop</em>
            </span>
          </SectionTitle>
          <Link
            href="/shop"
            className="-my-3 py-3 font-mono text-sm font-bold uppercase underline decoration-red decoration-2 underline-offset-4"
          >
            Shop all →
          </Link>
        </div>

        {designs.length === 0 && (
          <p className="reveal mt-8 rounded-2xl border-[3px] border-dashed border-ink/40 p-6 font-display text-3xl uppercase">
            The first designs land <em className="font-serif normal-case text-red">soon.</em>
          </p>
        )}
        <div className="mt-8 space-y-10">
          {designs.map((d, i) => {
            const flip = i % 2 === 1;
            const glow = d.versions[0].artworkHex;
            return (
              <Link
                key={d.slug}
                href={`/product/${d.slug}`}
                style={{ transform: `rotate(${flip ? 0.5 : -0.5}deg)` }}
                className="reveal tilt group grid overflow-hidden rounded-[22px] border-[3px] border-ink bg-white shadow-hard md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
              >
                <Stage
                  glow={glow}
                  word={d.name.split(" ")[0]}
                  tone={stageTone(d, undefined, !!findPhoto(d))}
                  className={`flex aspect-[16/12] items-center justify-center border-b-[3px] border-ink md:aspect-auto md:min-h-[26rem] md:border-b-0 ${flip ? "md:order-2 md:border-l-[3px]" : "md:border-r-[3px]"}`}
                >
                  <ProductVisual
                    design={d}
                    sizes="(min-width: 768px) 600px, 92vw"
                    artClassName="w-[48%] drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.05] group-hover:-rotate-2 md:w-[46%]"
                  />
                  {d.garmentType && (
                    <span className="absolute top-3 left-3 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[0.6875rem] font-bold uppercase">
                      {garmentTypeLabel[d.garmentType]}
                    </span>
                  )}
                  <span className="absolute top-3 right-4 font-display text-5xl leading-none text-paper/80">
                    0{i + 1}
                  </span>
                </Stage>

                <div className="relative flex min-w-0 flex-col justify-end gap-4 p-5 md:p-9">
                  <div className="@container">
                    <p className="font-mono text-[0.6875rem] font-bold tracking-[0.08em] text-muted uppercase">
                      No. 0{i + 1} · {d.colours.map((c) => c.name).join(" / ")} · 350 GSM
                    </p>
                    <h3
                      className="mt-1.5 font-display leading-[0.9] tracking-[-0.01em] uppercase"
                      style={{ fontSize: fitTitle(d.name, 68) }}
                    >
                      {d.name}
                    </h3>
                  </div>

                  {d.hasVersions ? (
                    <div className="flex items-center gap-2" aria-label="Two artwork versions">
                      {d.versions.map((v) => (
                        <span
                          key={v.key}
                          className={`relative flex size-12 items-center justify-center overflow-hidden rounded-[10px] border-[2.5px] border-ink ${stageTone(d, undefined, !!findPhoto(d, "front", v.key)) === "light" ? "bg-[#e6dfd1]" : "bg-ink"}`}
                        >
                          <ProductVisual design={d} version={v.key} sizes="48px" artClassName="w-9" />
                        </span>
                      ))}
                      <span className="ml-1 font-mono text-[0.6875rem] text-muted uppercase">2 versions</span>
                    </div>
                  ) : d.colours.length > 1 ? (
                    <div className="flex items-center gap-1.5" aria-label={`${d.colours.length} colours`}>
                      {d.colours.map((c) => (
                        <span
                          key={c.name}
                          title={c.name}
                          className="size-6 rounded-full border-[2.5px] border-ink"
                          style={{ background: c.hex }}
                        />
                      ))}
                      <span className="ml-1 font-mono text-[0.6875rem] text-muted uppercase">
                        {d.colours.length} colours
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-4 border-t-[2.5px] border-dashed border-ink/25 pt-4">
                    <p className="font-mono text-sm font-bold">
                      <Price design={d} showOff />
                      {pairPrice(d) !== null && (
                        <span className="ml-2 text-red">· pair {formatPrice(pairPrice(d))}</span>
                      )}
                    </p>
                    <span className="inline-flex min-h-11 items-center rounded-[12px] border-[3px] border-ink bg-red px-4 text-sm font-bold tracking-wide whitespace-nowrap text-white uppercase shadow-hard-sm transition-transform group-hover:translate-x-1">
                      View →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Statement band */}
      <section
        className="relative mt-24 overflow-hidden border-y-[3px] border-ink bg-red text-paper"
        aria-label="Built heavy"
      >
        <div className="halftone pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative mx-auto flex max-w-[105rem] flex-col gap-6 px-4 py-16 md:flex-row md:items-center md:justify-between md:px-6 xl:px-10 md:py-24">
          <h2
            className="mix reveal font-display text-[clamp(4rem,19vw,11.5rem)] leading-[0.82] uppercase"
            style={accent("#0e0e0e")}
          >
            <span className="slide-l">No thin</span>
            <br />
            <em className="slide-r">stuff.</em>
          </h2>
          <div className="reveal flex flex-col items-start gap-5 md:items-end">
            <p className="max-w-xs text-lg leading-snug font-medium md:text-right">
              350 GSM, cut relaxed and oversized. You feel it the moment you pick it up.
            </p>
            <SpinBadge
              text="HEAVY ON PURPOSE • 350 GSM • "
              center="✦"
              size={112}
              tone="ink"
              className="wiggle relative"
            />
          </div>
        </div>
      </section>

      {/* The build */}
      <section className="relative mx-auto max-w-[105rem] px-4 pt-20 md:px-6 xl:px-10" aria-labelledby="build-title">
        <div className="reveal flex flex-wrap items-end gap-x-5 gap-y-2">
          <SectionTitle style={accent("#3550e0")}>
            <span id="build-title">
              Built <em>heavy</em>
            </span>
          </SectionTitle>
          <Scribble arrow="down" rotate={6} tone="blue" className="text-xl">
            read the specs
          </Scribble>
        </div>
        <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed font-medium">
          Every VYBD hoodie starts from the same heavyweight base, cut relaxed and oversized, with the artwork printed
          or embroidered to suit the design.
        </p>
        <div className="reveal mt-6">
          <SpecTiles />
        </div>
      </section>

      {/* Details */}
      <section className="mx-auto max-w-[105rem] px-4 pt-20 md:px-6 xl:px-10" aria-labelledby="details-title">
        <SectionTitle className="reveal" style={accent("#6a3be0")}>
          <span id="details-title">
            The <em>little</em> things
          </span>
        </SectionTitle>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              n: "01",
              title: "Artwork",
              text: "Large illustrations across the chest and sleeves.",
              tone: "bg-red",
            },
            {
              n: "02",
              title: "Matching pieces",
              text: "Some designs come in two versions whose artwork lines up side by side.",
              tone: "bg-violet",
            },
            {
              n: "03",
              title: "Connector",
              text: "A detachable connector at the elbow.",
              tone: "bg-blue",
            },
          ].map((item, i) => (
            <li
              key={item.title}
              style={{ transform: `rotate(${[-1, 0.8, -0.6][i]}deg)` }}
              className="reveal tilt relative overflow-hidden rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard-sm"
            >
              <span
                aria-hidden
                className={`absolute top-0 right-0 h-full w-2.5 border-l-[3px] border-ink ${item.tone}`}
              />
              <p className="font-mono text-xs font-bold text-red">{item.n}</p>
              <p className="mt-1 font-display text-3xl uppercase">{item.title}</p>
              <p className="mt-1.5 pr-3 text-sm leading-relaxed">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
