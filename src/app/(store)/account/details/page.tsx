import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ContentPage } from "@/components/content-page";
import { ProfileForm } from "@/components/profile-form";
import { currentCustomer, getProfile, signupHints } from "@/lib/customer";

export const metadata: Metadata = {
  title: "Your details",
  robots: { index: false },
};

export default function DetailsPage({ searchParams }: PageProps<"/account/details">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-3xl px-4" />}>
      <Details searchParams={searchParams} />
    </Suspense>
  );
}

async function Details({ searchParams }: { searchParams: PageProps<"/account/details">["searchParams"] }) {
  const { next } = await searchParams;
  const customer = await currentCustomer();
  if (!customer) redirect("/sign-in?next=/account/details");
  const profile = await getProfile(customer.id);
  const hints = profile ? null : await signupHints();
  const isNew = !profile;

  return (
    <ContentPage
      eyebrow={isNew ? "Almost done" : "Account"}
      title={
        isNew ? (
          <>
            Your <em>details</em>
          </>
        ) : (
          <>
            Edit <em>details</em>
          </>
        )
      }
      intro={
        isNew
          ? "Where should your hoodies go? We save this so every checkout fills itself in. You can change it any time."
          : "Used to fill in checkout. You can still change the address on any single order."
      }
    >
      <ProfileForm
        email={customer.email}
        next={typeof next === "string" ? next : "/account"}
        isNew={isNew}
        initial={
          profile ?? { name: hints!.name, phone: hints!.phone, line1: "", line2: "", city: "", state: "", pincode: "" }
        }
      />
    </ContentPage>
  );
}
