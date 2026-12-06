import type { ReactNode } from "react";
import { Chip } from "@/components/ui";

/** Shared frame for text pages: help, about and policies. */
export function ContentPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-8 md:px-6 md:pt-14">
      <Chip>{eyebrow}</Chip>
      <h1 className="mix mt-4 font-display text-[clamp(3.25rem,14vw,6rem)] leading-[0.88] uppercase">{title}</h1>
      {intro && <p className="mt-4 max-w-xl text-[1.0625rem] leading-snug font-medium">{intro}</p>}
      <div className="mt-10 space-y-10">{children}</div>
    </article>
  );
}

export function Section({ n, title, children }: { n?: string; title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="flex items-baseline gap-3 font-display text-3xl uppercase">
        {n && <span className="font-mono text-sm text-red">{n}</span>}
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed">{children}</div>
    </section>
  );
}
