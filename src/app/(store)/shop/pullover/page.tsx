import type { Metadata } from "next";
import { ShopGrid } from "@/components/shop-grid";
import { getDesigns } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Pullover hoodies",
  description: "VYBD pullover hoodies: heavyweight 350 GSM, relaxed oversized fit.",
};

export default async function PulloverPage() {
  const designs = await getDesigns("pullover");
  return (
    <ShopGrid
      title={<>Pull<em>overs</em></>}
      intro="Heavyweight 350 GSM, relaxed oversized fit."
      designs={designs}
      active="pullover"
    />
  );
}
