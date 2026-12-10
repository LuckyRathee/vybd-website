import Link from "next/link";
import { Logo } from "@/components/site-header";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t-[3px] border-ink bg-ink text-paper">
      <div className="mx-auto grid max-w-[105rem] gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6 xl:px-10">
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
          <h2 className="text-xs font-bold tracking-[0.16em] text-paper/60 uppercase">Help</h2>
          <ul className="mt-3 space-y-2 font-bold">
            <li><Link href="/size-guide" className="hover:text-red">Size guide</Link></li>
            <li><Link href="/track" className="hover:text-red">Track my order</Link></li>
            <li><Link href="/contact" className="hover:text-red">Contact and support</Link></li>
            <li><Link href="/about" className="hover:text-red">About VYBD</Link></li>
            <li><Link href="/blog" className="hover:text-red">Blog</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-bold tracking-[0.16em] text-paper/60 uppercase">Policies</h2>
          <ul className="mt-3 space-y-2 font-bold">
            <li><Link href="/policies/shipping" className="hover:text-red">Shipping</Link></li>
            <li><Link href="/policies/returns" className="hover:text-red">Returns</Link></li>
            <li><Link href="/policies/exchanges" className="hover:text-red">Exchanges</Link></li>
            <li><Link href="/policies/refunds" className="hover:text-red">Refunds</Link></li>
            <li><Link href="/policies/terms" className="hover:text-red">Terms</Link></li>
            <li><Link href="/policies/privacy" className="hover:text-red">Privacy</Link></li>
          </ul>
          <p className="mt-5 text-xs font-bold text-paper/70">UPI · Cards · Netbanking · Wallets via Razorpay</p>
        </div>
      </div>
      <div className="overflow-hidden px-4 md:px-6" aria-hidden>
        <span className="outline-text block text-center font-logo text-[31vw] leading-[0.78] text-paper/25 md:text-[18.75rem]">
          VYBD
        </span>
      </div>
      <div className="border-t border-paper/15">
        <p className="mx-auto max-w-[105rem] px-4 py-5 text-xs text-paper/55 md:px-6 xl:px-10">© VYBD. All rights reserved.</p>
      </div>
    </footer>
  );
}
