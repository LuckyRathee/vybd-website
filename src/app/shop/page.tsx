import type { Metadata } from "next";
import { ShopGrid } from "@/components/shop-grid";
import { getDesigns } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Shop all hoodies",
  description: "Every VYBD hoodie: heavyweight 350 GSM, relaxed oversized fit.",
};

export default async function ShopPage() {
  const designs = await getDesigns();
  return (
    <ShopGrid
      title={<>All <em>hoodies</em></>}
      intro="Heavyweight 350 GSM, relaxed oversized fit, sizes S to XXL."
      designs={designs}
    />
  );
}
