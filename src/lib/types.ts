/**
 * Catalogue types. Field names follow docs/06-data-model.md so the seed
 * file can be swapped for the database without touching the pages.
 */

import type { Palette } from "@/lib/palette";

/** Every size the shop can sell, smallest first. Each design picks its own from these. */
export const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"] as const;
export type Size = (typeof ALL_SIZES)[number];
/** The sizes a new design starts with. */
export const SIZES: readonly Size[] = ["S", "M", "L", "XL", "XXL"];

export function isSize(s: unknown): s is Size {
  return typeof s === "string" && (ALL_SIZES as readonly string[]).includes(s);
}

/** Known sizes only, no repeats, smallest first. */
export function sortSizes(list: readonly unknown[]): Size[] {
  return ALL_SIZES.filter((s) => list.includes(s));
}

export type GarmentType = "zipper" | "pullover";
export type PrintMethod = "dtf" | "embroidery" | "mixed";
export type DesignStatus = "draft" | "live" | "archived";
export type VersionKey = "a" | "b";

export type GarmentColour = {
  name: string;
  hex: string;
};

export type DesignVersion = {
  key: VersionKey;
  /** Working label until the owner names the versions (docs/12, Q9). */
  label: string;
  /** Accent colour of this version's artwork, used by the placeholder art. */
  artworkHex: string;
};

export const IMAGE_SLOTS = ["front", "back", "on_model", "detail", "connector", "side_by_side", "cutout"] as const;
export type ImageSlot = (typeof IMAGE_SLOTS)[number];

export type DesignImage = {
  id: string;
  slot: ImageSlot;
  /** Null for photos shared by both versions (back, on-model, detail...). */
  version: VersionKey | null;
  /** Garment colour name the photo shows; null when it applies to every colour. */
  colour: string | null;
  url: string;
  alt: string;
  sortOrder: number;
  /** Colours read from the photo (front and cut-out photos only). */
  palette?: Palette | null;
};

export type Design = {
  slug: string;
  name: string;
  /** True while the name is a working label, not the final product name. */
  nameIsPlaceholder: boolean;
  description: string;
  /** Null while the garment type is still open; such designs stay off category pages. */
  garmentType: GarmentType | null;
  printMethod: PrintMethod | null;
  /** Garment colours on offer, default first. Always at least one. */
  colours: GarmentColour[];
  /** The default colour (same as colours[0]). */
  colour: GarmentColour;
  /** False for a single hoodie: only version "a" exists and no version picker is shown. */
  hasVersions: boolean;
  versions: [DesignVersion, DesignVersion];
  /** Price of one hoodie in paise, GST included. Null until set (docs/12, Q12). */
  price: number | null;
  status: DesignStatus;
  sortOrder: number;
  /**
   * Available units per colour name, version and size. Null means stock is not
   * tracked (seed mode without a database), and every size is available.
   */
  stock: Record<string, Record<VersionKey, Record<Size, number>>> | null;
  /** Original price in paise, shown crossed out when higher than `price`. Display only. */
  compareAtPrice: number | null;
  /** Sizes this design is sold in, smallest first. */
  sizes: Size[];
  /** Product photos; empty until uploaded, in which case drawings are shown. */
  images: DesignImage[];
};
