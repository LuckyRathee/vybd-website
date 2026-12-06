import type { Metadata } from "next";
import { BagPageContent } from "@/components/bag-page";

export const metadata: Metadata = {
  title: "Bag",
  robots: { index: false },
};

export default function BagPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:px-6 md:pt-14">
      <h1 className="mix font-display text-[clamp(3.25rem,15vw,6.5rem)] leading-[0.88] uppercase">
        Your <em>bag</em>
      </h1>
      <BagPageContent />
    </div>
  );
}
