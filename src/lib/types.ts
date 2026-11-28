/**
 * Catalogue types. Field names follow docs/06-data-model.md so the seed
 * file can be swapped for the database without touching the pages.
 */

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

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

export const IMAGE_SLOTS = ["front", "back", "on_model", "detail", "connector", "side_by_side"] as const;
export type ImageSlot = (typeof IMAGE_SLOTS)[number];

export type DesignImage = {
  id: string;
  slot: ImageSlot;
  /** Null for photos shared by both versions (back, on-model, detail...). */
  version: VersionKey | null;
  url: string;
  alt: string;
  sortOrder: number;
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
  colour: GarmentColour;
  versions: [DesignVersion, DesignVersion];
  /** Price of one hoodie in paise, GST included. Null until set (docs/12, Q12). */
  price: number | null;
  status: DesignStatus;
  sortOrder: number;
  /**
   * Available units per version and size. Null means stock is not tracked yet
   * (docs/12, Q13), and every size is treated as available.
   */
  stock: Record<VersionKey, Record<Size, number>> | null;
  /** Product photos; empty until uploaded, in which case drawings are shown. */
  images: DesignImage[];
};
