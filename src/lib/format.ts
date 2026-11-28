import type { GarmentType, PrintMethod } from "@/lib/types";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Prices are stored in paise. */
export function formatPrice(paise: number | null): string {
  return paise === null ? "Price soon" : inr.format(paise / 100);
}

export const garmentTypeLabel: Record<GarmentType, string> = {
  zipper: "Zipper",
  pullover: "Pullover",
};

export const printMethodLabel: Record<PrintMethod, string> = {
  dtf: "DTF print",
  embroidery: "Embroidery",
  mixed: "DTF + embroidery",
};
