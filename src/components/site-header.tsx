import Link from "next/link";

const nav = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop/zipper", label: "Zipper" },
  { href: "/shop/pullover", label: "Pullover" },
];

export function Logo({ className = "" }: { className?: string }) {
  // Text wordmark until the final logo file is supplied (docs/12, Q1).
  return (
    <span className={`font-display text-[28px] leading-none tracking-[0.005em] ${className}`}>
      VYBD
      <span className="ml-1 inline-block size-2.5 rounded-full border-[2.5px] border-ink bg-red align-baseline" />
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30">
      <div className="flex h-8 items-center justify-center bg-ink px-4 text-[11px] font-bold tracking-[0.12em] text-paper uppercase">
        Drop 01 is live <span className="mx-2 text-red">✦</span> Winter hoodies
      </div>
      <div className="border-b-[3px] border-ink bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link href="/" aria-label="VYBD home">
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative px-3 py-2 font-mono text-sm font-bold uppercase after:absolute after:inset-x-3 after:bottom-1 after:h-[3px] after:origin-left after:scale-x-0 after:bg-red after:transition-transform hover:after:scale-x-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <details className="group relative md:hidden">
              <summary
                className="flex size-11 cursor-pointer list-none items-center justify-center rounded-[10px] border-[3px] border-ink bg-white shadow-hard-sm [&::-webkit-details-marker]:hidden"
                aria-label="Menu"
              >
                <span className="relative block h-3.5 w-4 border-y-[2.5px] border-ink after:absolute after:inset-x-0 after:top-[3.5px] after:border-t-[2.5px] after:border-ink" />
              </summary>
              <nav
                aria-label="Mobile"
                className="absolute right-0 mt-3 w-52 rounded-2xl border-[3px] border-ink bg-white p-2 shadow-hard"
              >
                {nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-3 font-bold uppercase hover:bg-ink hover:text-paper"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </details>
            <span
              className="flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-red font-bold text-white shadow-hard-sm"
              aria-label="Bag, 0 items"
              title="Bag"
            >
              0
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
