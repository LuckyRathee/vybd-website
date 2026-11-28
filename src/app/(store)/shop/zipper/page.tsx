import type { Metadata } from "next";
import { ShopGrid } from "@/components/shop-grid";
import { getDesigns } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Zipper hoodies",
  description: "VYBD zip hoodies: heavyweight 350 GSM with a metal zipper.",
};

export default async function ZipperPage() {
  const designs = await getDesigns("zipper");
  return (
    <ShopGrid
      title={<>Zip <em>hoodies</em></>}
      intro="Heavyweight 350 GSM with a premium metal zipper."
      designs={designs}
      active="zipper"
    />
  );
}
