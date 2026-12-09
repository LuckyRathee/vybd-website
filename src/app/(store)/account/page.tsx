import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutCustomer } from "@/app/(store)/account/actions";
import { ContentPage, Section } from "@/components/content-page";
import { SignInForm } from "@/components/sign-in-form";
import { ButtonLink } from "@/components/ui";
import { currentCustomer } from "@/lib/customer";
import { formatPrice } from "@/lib/format";
import { db } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false },
};

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <ContentPage
      eyebrow="Account"
      title={
        <>
          Your <em>VYBD</em>
        </>
      }
    >
      <Suspense fallback={<div className="h-40 rounded-2xl bg-ink/10" />}>
        <AccountBody searchParams={searchParams} />
      </Suspense>
    </ContentPage>
  );
}

const STATUS: Record<string, string> = {
  pending_payment: "Awaiting payment",
  expired: "Not paid",
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

async function AccountBody({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const { next } = await searchParams;
  const customer = await currentCustomer();

  if (!customer) {
    return (
      <div className="max-w-md space-y-6">
        <p className="text-[1.0625rem] leading-snug font-medium">
          Sign in to see your orders and check out faster. Guest checkout still works without an account.
        </p>
        <div className="rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard">
          <SignInForm next={typeof next === "string" ? next : undefined} />
        </div>
      </div>
    );
  }

  // Orders placed with this email, signed in or as a guest. Unpaid leftovers are hidden.
  const { data: orders } = await db()
    .from("orders")
    .select("number, status, total, created_at, access_key, courier, tracking_number, order_lines(quantity)")
    .eq("email", customer.email)
    .not("status", "in", "(pending_payment,expired)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm">
        <p className="text-sm">
          Signed in as <span className="font-bold">{customer.email}</span>
        </p>
        <form action={signOutCustomer}>
          <button type="submit" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
            Sign out
          </button>
        </form>
      </div>

      <Section title="Your orders">
        {(orders ?? []).length === 0 ? (
          <div className="space-y-4">
            <p>No orders yet.</p>
            <ButtonLink href="/shop">Shop hoodies →</ButtonLink>
          </div>
        ) : (
          <ul className="space-y-3">
            {orders!.map((o) => {
              const count = (o.order_lines as { quantity: number }[]).reduce((n, l) => n + l.quantity, 0);
              return (
                <li key={o.number}>
                  <Link
                    href={`/order/${o.number}?k=${o.access_key}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border-[3px] border-ink bg-white p-4 shadow-hard-sm transition-transform hover:-translate-y-0.5"
                  >
                    <span>
                      <span className="block font-mono font-bold">{o.number}</span>
                      <span className="font-mono text-[0.6875rem] text-muted uppercase">
                        {new Date(o.created_at).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })} ·{" "}
                        {count} {count === 1 ? "hoodie" : "hoodies"}
                        {o.tracking_number && ` · ${o.courier} ${o.tracking_number}`}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-mono font-bold">{formatPrice(o.total)}</span>
                      <span className="font-mono text-[0.6875rem] font-bold text-red uppercase">{STATUS[o.status] ?? o.status}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
