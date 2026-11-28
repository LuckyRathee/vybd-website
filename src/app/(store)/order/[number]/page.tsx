import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentPage } from "@/components/content-page";
import { Pending } from "@/components/pending";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

export default function OrderPage({ params }: PageProps<"/order/[number]">) {
  return (
    <ContentPage
      eyebrow="Order"
      title={
        <>
          Got <em>it.</em>
        </>
      }
    >
      <Suspense fallback={<div className="h-24 rounded-2xl bg-ink/10" />}>
        <OrderDetails params={params} />
      </Suspense>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/track" variant="secondary">
          Track order
        </ButtonLink>
        <ButtonLink href="/shop">Keep shopping →</ButtonLink>
      </div>
    </ContentPage>
  );
}

async function OrderDetails({ params }: { params: PageProps<"/order/[number]">["params"] }) {
  const { number } = await params;
  return (
    <div className="space-y-4">
      <p className="font-mono text-sm uppercase">
        Order <span className="font-bold">{decodeURIComponent(number).slice(0, 40)}</span>
      </p>
      <Pending>Items, delivery address and amount paid appear here once orders are stored and payments are connected.</Pending>
    </div>
  );
}
