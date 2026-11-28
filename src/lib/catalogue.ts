import { cacheLife, cacheTag } from "next/cache";
import { artworkColours, defaultArtwork } from "@/data/art";
import { designs as seedDesigns } from "@/data/designs";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";
import { SIZES, type Design, type GarmentType, type ImageSlot, type PrintMethod, type Size, type VersionKey } from "@/lib/types";

/**
 * The only module the shop uses to read the catalogue.
 * - With Supabase configured, it reads live designs from the database.
 * - Without it, it falls back to the seed file so the site still runs locally.
 * Admin changes call updateTag(CATALOGUE_TAG) so the shop shows them at once.
 */
export const CATALOGUE_TAG = "catalogue";

type DesignRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  garment_type: GarmentType | null;
  print_method: PrintMethod | null;
  version_a_label: string;
  version_b_label: string;
  price: number | null;
  status: "draft" | "live" | "archived";
  sort_order: number;
  design_colours: { name: string; hex: string; sort_order: number }[];
  variants: { version: VersionKey; size: Size; stock: number; reserved: number }[];
  design_images: { id: string; slot: ImageSlot; version: VersionKey | null; url: string; alt: string; sort_order: number }[];
};

export function toDesign(row: DesignRow): Design {
  const art = artworkColours[row.slug] ?? defaultArtwork;
  const colour = [...row.design_colours].sort((x, y) => x.sort_order - y.sort_order)[0] ?? { name: "Black", hex: "#0e0e0e" };

  // No variant row means that version and size cannot be bought.
  const stock = { a: {}, b: {} } as Record<VersionKey, Record<Size, number>>;
  for (const v of ["a", "b"] as const) for (const s of SIZES) stock[v][s] = 0;
  for (const v of row.variants) stock[v.version][v.size] = Math.max(0, v.stock - v.reserved);

  return {
    slug: row.slug,
    name: row.name,
    nameIsPlaceholder: false,
    description: row.description,
    garmentType: row.garment_type,
    printMethod: row.print_method,
    colour: { name: colour.name, hex: colour.hex },
    versions: [
      { key: "a", label: row.version_a_label, artworkHex: art.a },
      { key: "b", label: row.version_b_label, artworkHex: art.b },
    ],
    price: row.price,
    status: row.status,
    sortOrder: row.sort_order,
    stock,
    images: [...(row.design_images ?? [])]
      .sort((x, y) => x.sort_order - y.sort_order)
      .map((i) => ({ id: i.id, slot: i.slot, version: i.version, url: i.url, alt: i.alt, sortOrder: i.sort_order })),
  };
}

export const DESIGN_SELECT =
  "id, slug, name, description, garment_type, print_method, version_a_label, version_b_label, price, status, sort_order, design_colours(name, hex, sort_order), variants(version, size, stock, reserved), design_images(id, slot, version, url, alt, sort_order)";

async function liveDesigns(): Promise<Design[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOGUE_TAG);

  if (!hasDatabase()) {
    return seedDesigns.filter((d) => d.status === "live").sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const { data, error } = await db()
    .from("designs")
    .select(DESIGN_SELECT)
    .eq("status", "live")
    .order("sort_order");
  if (error) throw new Error(`Could not load the catalogue: ${error.message}`);
  return (data as unknown as DesignRow[]).map(toDesign);
}

export async function getDesigns(garmentType?: GarmentType): Promise<Design[]> {
  const all = await liveDesigns();
  return garmentType ? all.filter((d) => d.garmentType === garmentType) : all;
}

export async function getDesign(slug: string): Promise<Design | null> {
  const all = await liveDesigns();
  return all.find((d) => d.slug === slug) ?? null;
}

export function isSizeAvailable(design: Design, version: VersionKey, size: Size): boolean {
  if (design.stock === null) return true;
  return design.stock[version][size] > 0;
}

export function isSoldOut(design: Design): boolean {
  if (design.stock === null) return false;
  return Object.values(design.stock).every((sizes) => Object.values(sizes).every((n) => n <= 0));
}

export type PublicSettings = { announcement: string };

/** Public store settings (announcement strip). Same cache tag as the catalogue. */
export async function getSiteSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOGUE_TAG);
  const fallback = { announcement: "Drop 01 is live" };
  if (!hasDatabase()) return fallback;
  const { data } = await db().from("site_settings").select("announcement").eq("id", true).maybeSingle();
  return { announcement: data?.announcement || fallback.announcement };
}
