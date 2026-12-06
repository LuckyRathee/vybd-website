import Link from "next/link";
import type { ReactNode } from "react";
import { ProductCard } from "@/components/product-card";
import type { Design, GarmentType } from "@/lib/types";

const filters: { href: string; label: string; type?: GarmentType }[] = [
  { href: "/shop", label: "All" },
  { href: "/shop/zipper", label: "Zipper", type: "zipper" },
  { href: "/shop/pullover", label: "Pullover", type: "pullover" },
];

export function ShopGrid({
  title,
  intro,
  designs,
  active,
}: {
  title: ReactNode;
  intro: string;
  designs: Design[];
  active?: GarmentType;
}) {
  return (
    <div className="mx-auto max-w-[105rem] px-4 pt-8 md:px-6 xl:px-10 md:pt-14">
      <h1 className="mix font-display text-[clamp(3.25rem,15vw,6.5rem)] leading-[0.88] tracking-[0.005em] uppercase">
        {title}
      </h1>
      <p className="mt-3 max-w-lg text-[0.9375rem] font-medium">{intro}</p>
      <p className="mt-2 font-mono text-xs font-bold text-muted uppercase">
        {String(designs.length).padStart(2, "0")} {designs.length === 1 ? "design" : "designs"}
      </p>

      <nav aria-label="Filter by style" className="mt-6 flex flex-wrap gap-2">
        {filters.map((f) => {
          const on = f.type === active;
          return (
            <Link
              key={f.href}
              href={f.href}
              aria-current={on ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border-[2.5px] border-ink px-4 font-mono text-xs font-bold uppercase ${on ? "bg-ink text-paper" : "bg-white hover:bg-ink hover:text-paper"}`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {designs.length === 0 ? (
        <p className="mt-10 rounded-2xl border-[3px] border-dashed border-ink bg-white p-6 font-medium">
          Nothing here yet. New styles land with the next drop.
        </p>
      ) : (
        <div className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {designs.map((d, i) => (
            <ProductCard key={d.slug} design={d} tilt={[-1.2, 1, 0.8, -0.9][i % 4]} />
          ))}
        </div>
      )}
    </div>
  );
}
