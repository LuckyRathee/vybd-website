import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import { Logo } from "@/components/site-header";
import { requireAdmin } from "@/lib/admin/auth";

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/designs", label: "Designs" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/settings", label: "Settings" },
];

/** Admin pages wait for the access check, so they are not expected to render instantly. */
export const instant = false;

/** Everything under here needs active staff. The check runs per request, inside Suspense. */
export default function SecureLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const staff = await requireAdmin();
  return (
    <>
      <header className="border-b-[3px] border-ink bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-6">
          <Link href="/admin" className="flex items-center gap-2">
            <Logo className="text-paper [&>span]:border-paper" />
            <span className="rounded-md bg-red px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">Admin</span>
          </Link>
          <nav aria-label="Admin" className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 font-mono text-xs font-bold whitespace-nowrap uppercase hover:bg-paper hover:text-ink">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-paper/70 sm:inline">
              {staff.email} · {staff.role}
            </span>
            <Link href="/" className="font-mono text-[11px] font-bold uppercase underline underline-offset-2">
              View shop
            </Link>
            <form action={signOut}>
              <button type="submit" className="rounded-lg border-[2px] border-paper px-2.5 py-1 font-mono text-[11px] font-bold uppercase hover:bg-paper hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-6 md:py-10">{children}</main>
    </>
  );
}

function AdminLoading() {
  return (
    <div className="flex flex-1 items-center justify-center py-24 font-mono text-sm text-muted uppercase" aria-busy="true">
      Loading…
    </div>
  );
}
