import Link from "next/link";
import { BagButton } from "@/components/bag-drawer";
import { Suspense } from "react";
import { MobileMenu, MobileMenuPlaceholder } from "@/components/mobile-menu";
import { getSiteSettings } from "@/lib/catalogue";

const nav = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop/zipper", label: "Zipper" },
  { href: "/shop/pullover", label: "Pullover" },
  { href: "/size-guide", label: "Size guide" },
];

export function Logo({ className = "" }: { className?: string }) {
  // Text wordmark until the final logo file is supplied (docs/12, Q1).
  return (
    <span className={`font-logo text-[1.75rem] leading-none tracking-[0.005em] ${className}`}>
      VYBD
      <span className="ml-1 inline-block size-2.5 rounded-full border-[2.5px] border-ink bg-red align-baseline" />
    </span>
  );
}

export async function SiteHeader() {
  const { announcement } = await getSiteSettings();
  return (
    <header className="sticky top-0 z-[65]">
      <div className="flex h-8 items-center justify-center bg-ink px-4 text-[0.6875rem] font-bold tracking-[0.12em] text-paper uppercase">
        {announcement} <span className="mx-2 text-red">✦</span> Winter hoodies
      </div>
      <div className="border-b-[3px] border-ink bg-paper">
        <div className="mx-auto flex h-16 max-w-[105rem] items-center justify-between px-4 md:px-6 xl:px-10">
          <Link href="/" aria-label="VYBD home" className="-my-2 py-2">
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
            <Suspense fallback={<MobileMenuPlaceholder />}>
              <MobileMenu items={nav} />
            </Suspense>
            <Link
              href="/account"
              aria-label="Account"
              className="flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-white shadow-hard-sm transition-transform hover:-rotate-3 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-[1.375rem]" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" strokeLinecap="round" />
              </svg>
            </Link>
            <BagButton />
          </div>
        </div>
      </div>
    </header>
  );
}
