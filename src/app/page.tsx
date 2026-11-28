import Link from "next/link";
import { OutlineWord, Scribble, SpinBadge } from "@/components/funky";
import { HoodieArt } from "@/components/hoodie-art";
import { SpecTiles } from "@/components/spec-tiles";
import { ButtonLink, Chip, SectionTitle, Ticker } from "@/components/ui";
import { getDesigns } from "@/lib/catalogue";
import { formatPrice, garmentTypeLabel } from "@/lib/format";

export default async function HomePage() {
  const designs = await getDesigns();
  const hero = designs[0];

  return (
    <>
      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl gap-10 overflow-x-clip px-4 pt-6 md:grid-cols-[1.05fr_1fr] md:items-center md:gap-12 md:px-6 md:pt-14">
        <div className="relative">
          <Chip>Drop 01 · Winter</Chip>
          <h1 className="mix mt-4 font-display text-[clamp(56px,17vw,128px)] leading-[0.86] tracking-[0.005em] uppercase">
            Heavy<em>weight</em>
            <br />
            hoodies<span className="text-red">.</span>
          </h1>
          <div className="mt-3 flex items-center gap-3">
            <span className="inline-block -rotate-2 border-[3px] border-ink bg-red px-3 pt-1 pb-0.5 font-display text-[clamp(34px,10vw,58px)] leading-none text-white shadow-[4px_4px_0_var(--color-ink)]">
              350 GSM
            </span>
            <Scribble rotate={-8} className="text-[19px] md:text-2xl">
              feel the
              <br />
              weight
            </Scribble>
          </div>
          <p className="mt-6 max-w-md text-[17px] leading-snug font-medium">
            Relaxed oversized fit. Large illustrated artwork.{" "}
            <em className="font-serif text-[1.2em] leading-none">Built for cold days.</em>
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/shop">Shop hoodies →</ButtonLink>
            <ButtonLink href="/shop/zipper" variant="secondary">
              Zip styles
            </ButtonLink>
          </div>
        </div>

        {hero && (
          <div className="relative">
            <Link
              href={`/product/${hero.slug}`}
              className="tilt relative block -rotate-1 overflow-hidden rounded-[20px] border-[3px] border-ink bg-ink shadow-hard-lg"
            >
              <OutlineWord className="absolute -bottom-3 -left-2 text-[150px] text-paper/15 md:text-[210px]">
                VYBD
              </OutlineWord>
              <div className="relative flex aspect-[5/4] items-center justify-center md:aspect-square">
                <HoodieArt design={hero} className="w-[58%]" />
              </div>
              <span className="absolute bottom-4 left-4 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
                {hero.name}
              </span>
            </Link>
            <SpinBadge
              text="350 GSM • HEAVYWEIGHT • DROP 01 • "
              center="01"
              size={104}
              className="absolute -top-9 -right-1 z-10 md:-right-6"
            />
          </div>
        )}
      </section>

      <Ticker
        className="mt-14 -rotate-1"
        items={["350 GSM", "heavy on purpose", "Relaxed oversized", "drop 01", "Sizes S to XXL", "zip & pullover"]}
      />

      {/* Designs */}
      <section className="mx-auto max-w-6xl px-4 pt-14 md:px-6" aria-labelledby="designs-title">
        <div className="flex items-end justify-between gap-4">
          <SectionTitle>
            <span id="designs-title">
              The <em>drop</em>
            </span>
          </SectionTitle>
          <Link href="/shop" className="font-mono text-sm font-bold uppercase underline underline-offset-4">
            Shop all →
          </Link>
        </div>

        <div className="mt-7 space-y-8">
          {designs.map((d, i) => (
            <Link
              key={d.slug}
              href={`/product/${d.slug}`}
              style={{ transform: `rotate(${i % 2 ? 0.5 : -0.5}deg)` }}
              className="tilt group grid overflow-hidden rounded-[20px] border-[3px] border-ink bg-white shadow-hard md:grid-cols-[1.2fr_1fr]"
            >
              <div className="relative flex aspect-[16/11] items-center justify-center overflow-hidden border-b-[3px] border-ink bg-ink md:aspect-auto md:min-h-80 md:border-r-[3px] md:border-b-0">
                <span
                  aria-hidden
                  className="absolute -right-2 -bottom-6 font-display text-[130px] leading-none text-paper/10 md:text-[180px]"
                >
                  0{i + 1}
                </span>
                <HoodieArt design={d} className="relative w-[46%] transition-transform duration-300 group-hover:scale-[1.04] md:w-[52%]" />
                {d.garmentType && (
                  <span className="absolute top-3 left-3 rounded-md border-[2.5px] border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
                    {garmentTypeLabel[d.garmentType]}
                  </span>
                )}
              </div>
              <div className="flex items-end justify-between gap-4 p-4 md:flex-col md:items-start md:justify-end md:p-8">
                <div>
                  <p className="font-mono text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
                    No. 0{i + 1} · {d.colour.name}
                  </p>
                  <h3 className="mt-1 font-display text-[40px] leading-[0.9] uppercase md:text-6xl">{d.name}</h3>
                  <p className="mt-2 font-mono text-sm font-bold">{formatPrice(d.price)}</p>
                </div>
                <span className="inline-flex min-h-11 items-center rounded-[12px] border-[3px] border-ink bg-red px-4 text-sm font-bold tracking-wide whitespace-nowrap text-white uppercase shadow-hard-sm">
                  View →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* The build */}
      <section className="relative mx-auto max-w-6xl px-4 pt-20 md:px-6" aria-labelledby="build-title">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <SectionTitle>
            <span id="build-title">
              Built <em>heavy</em>
            </span>
          </SectionTitle>
          <Scribble arrow="down" rotate={6} className="text-xl">
            no thin stuff
          </Scribble>
        </div>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed font-medium">
          Every VYBD hoodie starts from the same heavyweight base, cut relaxed and oversized, with the artwork printed or
          embroidered to suit the design.
        </p>
        <div className="mt-6">
          <SpecTiles />
        </div>
      </section>

      {/* Details */}
      <section className="mx-auto max-w-6xl px-4 pt-20 md:px-6" aria-labelledby="details-title">
        <SectionTitle>
          <span id="details-title">
            The <em>little</em> things
          </span>
        </SectionTitle>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { n: "01", title: "Artwork", text: "Large illustrations across the chest and sleeves." },
            { n: "02", title: "Two versions", text: "Each design comes in two versions whose artwork lines up side by side." },
            { n: "03", title: "Connector", text: "A detachable connector at the elbow." },
          ].map((item, i) => (
            <li
              key={item.title}
              style={{ transform: `rotate(${[-1, 0.8, -0.6][i]}deg)` }}
              className="tilt rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard-sm"
            >
              <p className="font-mono text-xs font-bold text-red">{item.n}</p>
              <p className="mt-1 font-display text-3xl uppercase">{item.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
