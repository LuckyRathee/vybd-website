import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { introPair } from "@/components/intro-gate";
import { GoOn, SignInForm } from "@/components/sign-in-form";
import { getDesigns } from "@/lib/catalogue";
import { currentCustomer } from "@/lib/customer";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

const PERKS = ["Every order and its tracking in one place", "Checkout fills itself in", "First word on new drops"];

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const pair = introPair(await getDesigns());

  return (
    <div className="grid md:min-h-[calc(100svh-var(--header-h))] md:grid-cols-[1.05fr_1fr]">
      {/* Brand side: the two hoodies, locked together like the opening scene */}
      <aside className="relative flex flex-col justify-between gap-4 overflow-hidden bg-ink px-6 py-8 text-paper md:px-10 md:py-12 xl:px-16">
        <div aria-hidden className="pointer-events-none absolute -top-1/4 -left-1/4 size-[80%] rounded-full bg-red/35 blur-[90px]" />
        <div aria-hidden className="pointer-events-none absolute -right-1/4 -bottom-1/4 size-[70%] rounded-full bg-violet/25 blur-[90px]" />

        <p className="relative font-mono text-xs font-bold tracking-[0.14em] text-paper/70 uppercase">VYBD account</p>

        {pair && (
          <div aria-hidden className="relative mx-auto my-6 hidden w-full max-w-[34rem] items-end justify-center md:flex">
            {pair.map((side, i) => (
              <div
                key={side.url}
                className={`relative aspect-[100/98] w-1/2 ${i === 0 ? "-mr-[7%] -rotate-6" : "-ml-[7%] rotate-6"}`}
              >
                <Image src={side.url} alt="" fill sizes="(min-width: 768px) 17rem, 0px" className="object-contain object-bottom drop-shadow-[0_24px_30px_rgba(0,0,0,0.5)]" />
              </div>
            ))}
          </div>
        )}

        <div className="relative">
          <p className="mix font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.88] uppercase">
            Worn <em className="text-red">loud.</em>
            <br />
            Tracked easy.
          </p>
          <ul className="mt-5 hidden space-y-2 md:block">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm font-medium text-paper/85">
                <span aria-hidden className="size-2 rotate-45 bg-red" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="flex items-start justify-center bg-paper px-5 py-10 md:items-center md:px-10">
        <Suspense fallback={<div className="h-[32rem] w-full max-w-md rounded-2xl bg-ink/5" />}>
          <SignedInGuard searchParams={searchParams} />
          <SignInForm />
        </Suspense>
      </section>
    </div>
  );
}

/** Someone already signed in goes straight on, with their saved bag loaded first. */
async function SignedInGuard({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { next } = await searchParams;
  if (!(await currentCustomer())) return null;
  return <GoOn to={typeof next === "string" && /^\/(?!\/)/.test(next) && !next.startsWith("/sign-in") ? next : "/account"} />;
}
