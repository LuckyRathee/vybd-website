import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { ProductBuy } from "@/components/product-buy";
import { ProductCard } from "@/components/product-card";
import { SpecTiles } from "@/components/spec-tiles";
import { SectionTitle } from "@/components/ui";
import { getDesign, getDesigns } from "@/lib/catalogue";

export async function generateStaticParams() {
  const designs = await getDesigns();
  // The build needs at least one path. With no live designs yet, this
  // placeholder renders the not-found page.
  if (designs.length === 0) return [{ slug: "coming-soon" }];
  return designs.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const design = await getDesign(slug);
  if (!design) return {};
  return {
    title: `${design.name} hoodie`,
    description: `${design.name}: heavyweight 350 GSM ${design.colour.name.toLowerCase()} hoodie, relaxed oversized fit.`,
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 md:pt-10" aria-busy="true">
      <div className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:gap-10">
        <div className="-mx-4 aspect-square bg-ink md:mx-0 md:aspect-[4/5] md:rounded-3xl" />
        <div className="space-y-4">
          <div className="h-12 w-2/3 rounded-lg bg-ink/10" />
          <div className="h-4 w-1/2 rounded bg-ink/10" />
          <div className="h-20 rounded-2xl bg-ink/10" />
          <div className="h-12 rounded-xl bg-ink/10" />
        </div>
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const design = await getDesign(slug);
  if (!design) notFound();

  const others = (await getDesigns()).filter((d) => d.slug !== design.slug).slice(0, 3);
  const [versionA, versionB] = design.versions;

  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 md:pt-10">
      <ProductBuy design={design} />

      <section className="pt-10 md:pt-16" aria-labelledby="build-title">
        <SectionTitle>
          <span id="build-title">Built <em>heavy</em></span>
        </SectionTitle>
        <div className="mt-5">
          <SpecTiles design={design} />
        </div>
      </section>

      <section className="pt-12" aria-labelledby="details-title">
        <SectionTitle style={{ "--accent": "#6a3be0" } as CSSProperties}>
          <span id="details-title">Up <em>close</em></span>
        </SectionTitle>
        <ul className="mt-5 grid grid-cols-3 gap-3 md:gap-5">
          {(
            [
              { slot: "detail", label: "Artwork" },
              { slot: "on_model", label: "On model" },
              { slot: "connector", label: "Connector" },
            ] as const
          ).map(({ slot, label }) => {
            const photo = findPhoto(design, slot);
            return (
              <li key={slot}>
                <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border-[3px] border-ink bg-charcoal shadow-hard-sm">
                  {photo ? (
                    <Image src={photo.url} alt={photo.alt} fill sizes="(min-width: 768px) 300px, 30vw" className="object-cover" />
                  ) : (
                    <span className="px-2 text-center font-mono text-[10px] font-bold text-paper/60 uppercase">Photo to come</span>
                  )}
                </div>
                <p className="mt-2 font-mono text-xs font-bold uppercase">{label}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="pt-12" aria-labelledby="match-title">
        <SectionTitle style={{ "--accent": "#3550e0" } as CSSProperties}>
          <span id="match-title">The <em>other</em> one</span>
        </SectionTitle>
        <div className="mt-5 flex items-center gap-4 rounded-2xl border-[3px] border-dashed border-ink bg-white p-3 md:max-w-xl">
          <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink">
            <ProductVisual design={design} version="b" sizes="80px" artClassName="w-16" />
          </span>
          <p className="text-sm leading-snug">
            <span className="block font-bold">
              {versionA.label} and {versionB.label}
            </span>
            This design comes in two versions whose artwork lines up when worn side by side.
          </p>
        </div>
      </section>

      {others.length > 0 && (
        <section className="pt-14" aria-labelledby="more-title">
          <SectionTitle>
            <span id="more-title">More <em>heavy</em> stuff</span>
          </SectionTitle>
          <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((d, i) => (
              <ProductCard key={d.slug} design={d} tilt={i % 2 ? 0.8 : -0.8} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
