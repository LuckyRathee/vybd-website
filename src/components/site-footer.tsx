import Link from "next/link";
import { Logo } from "@/components/site-header";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t-[3px] border-ink bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div>
          <Logo className="text-paper [&>span]:border-paper" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/75">
            Heavyweight 350 GSM hoodies with a relaxed oversized fit and large illustrated artwork.
          </p>
        </div>
        <div>
          <h2 className="text-xs font-bold tracking-[0.16em] text-paper/60 uppercase">Shop</h2>
          <ul className="mt-3 space-y-2 font-bold">
            <li><Link href="/shop" className="hover:text-red">Shop all</Link></li>
            <li><Link href="/shop/zipper" className="hover:text-red">Zipper hoodies</Link></li>
            <li><Link href="/shop/pullover" className="hover:text-red">Pullover hoodies</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-bold tracking-[0.16em] text-paper/60 uppercase">Pay with</h2>
          <p className="mt-3 text-sm font-bold">UPI · Cards · Netbanking · Wallets</p>
        </div>
      </div>
      <div className="overflow-hidden px-4 md:px-6" aria-hidden>
        <span className="outline-text block text-center font-display text-[31vw] leading-[0.78] text-paper/25 md:text-[300px]">
          VYBD
        </span>
      </div>
      <div className="border-t border-paper/15">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-paper/55 md:px-6">© VYBD. All rights reserved.</p>
      </div>
    </footer>
  );
}
