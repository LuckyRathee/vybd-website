import { cacheLife, cacheTag } from "next/cache";
import { parsePalette } from "@/lib/palette";
import { artworkColours, defaultArtwork } from "@/data/art";
import { designs as seedDesigns } from "@/data/designs";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";
import type { ShippingRule } from "@/lib/pricing";
import { ALL_SIZES, SIZES, sortSizes, type Design, type GarmentType, type ImageSlot, type PrintMethod, type Size, type VersionKey } from "@/lib/types";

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
  sizes?: string[] | null;
  compare_at_price?: number | null;
  version_a_label: string;
  version_b_label: string;
  has_versions: boolean;
  price: number | null;
  status: "draft" | "live" | "archived";
  sort_order: number;
  design_colours: { id: string; name: string; hex: string; sort_order: number }[];
  variants: { colour_id: string; version: VersionKey; size: Size; stock: number; reserved: number }[];
  design_images: {
    id: string;
    slot: ImageSlot;
    version: VersionKey | null;
    colour_id: string | null;
    url: string;
    alt: string;
    sort_order: number;
    palette?: unknown;
  }[];
};

export function toDesign(row: DesignRow): Design {
  const art = artworkColours[row.slug] ?? defaultArtwork;
  const sortedColours = [...row.design_colours].sort((x, y) => x.sort_order - y.sort_order);
  const colours = sortedColours.length ? sortedColours : [{ id: "", name: "Black", hex: "#0e0e0e", sort_order: 0 }];
  const colourName = new Map(colours.map((c) => [c.id, c.name]));

  // Stock by colour, version and size. No variant row means it cannot be bought.
  const stock: Record<string, Record<VersionKey, Record<Size, number>>> = {};
  for (const c of colours) {
    stock[c.name] = { a: {} as Record<Size, number>, b: {} as Record<Size, number> };
    for (const v of ["a", "b"] as const) for (const s of ALL_SIZES) stock[c.name][v][s] = 0;
  }
  const sizes = row.sizes?.length ? sortSizes(row.sizes) : [...SIZES];
  for (const v of row.variants) {
    const name = colourName.get(v.colour_id);
    // A size turned off in the admin is not for sale, whatever its stock row says.
    if (!sizes.includes(v.size)) continue;
    if (!name || (!row.has_versions && v.version === "b")) continue;
    stock[name][v.version][v.size] = Math.max(0, v.stock - v.reserved);
  }

  return {
    slug: row.slug,
    name: row.name,
    nameIsPlaceholder: false,
    description: row.description,
    garmentType: row.garment_type,
    printMethod: row.print_method,
    colours: colours.map((c) => ({ name: c.name, hex: c.hex })),
    colour: { name: colours[0].name, hex: colours[0].hex },
    hasVersions: row.has_versions,
    versions: [
      { key: "a", label: row.version_a_label, artworkHex: art.a },
      { key: "b", label: row.version_b_label, artworkHex: art.b },
    ],
    price: row.price,
    compareAtPrice: row.compare_at_price ?? null,
    sizes,
    status: row.status,
    sortOrder: row.sort_order,
    stock,
    images: [...(row.design_images ?? [])]
      .sort((x, y) => x.sort_order - y.sort_order)
      .map((i) => ({
        id: i.id,
        slot: i.slot,
        version: i.version,
        colour: i.colour_id ? (colourName.get(i.colour_id) ?? null) : null,
        url: i.url,
        alt: i.alt,
        sortOrder: i.sort_order,
        palette: parsePalette(i.palette),
      })),
  };
}

export const DESIGN_SELECT =
  "id, slug, name, description, garment_type, print_method, version_a_label, version_b_label, has_versions, price, compare_at_price, sizes, status, sort_order, design_colours(id, name, hex, sort_order), variants(colour_id, version, size, stock, reserved), design_images(id, slot, version, colour_id, url, alt, sort_order, palette)";

async function liveDesigns(): Promise<Design[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOGUE_TAG);

  if (!hasDatabase()) {
    return seedDesigns.filter((d) => d.status === "live").sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const load = (select: string) => db().from("designs").select(select).eq("status", "live").order("sort_order");
  let { data, error } = await load(DESIGN_SELECT);
  // Before the palette migration has run, load the shop without photo colours.
  if (error && /palette/.test(error.message)) ({ data, error } = await load(DESIGN_SELECT.replace(", palette)", ")")));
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

/** Re-exported for server components; browser code imports from design-helpers directly. */
export { isSoldOut } from "@/lib/design-helpers";

export type SupportContact = { email: string | null; whatsapp: string | null; hours: string | null };
export type PublicSettings = { announcement: string; shipping: ShippingRule; support: SupportContact };

/** Public store settings (announcement strip, shipping charge). Same cache tag as the catalogue. */
export async function getSiteSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOGUE_TAG);
  const fallback = {
    announcement: "Drop 01 is live",
    shipping: { fee: null, freeFrom: null },
    support: { email: null, whatsapp: null, hours: null },
  };
  if (!hasDatabase()) return fallback;
  const { data } = await db()
    .from("site_settings")
    .select("announcement, shipping_fee, free_shipping_threshold, support_email, support_whatsapp, support_hours")
    .eq("id", true)
    .maybeSingle();
  return {
    announcement: data?.announcement || fallback.announcement,
    shipping: { fee: data?.shipping_fee ?? null, freeFrom: data?.free_shipping_threshold ?? null },
    support: {
      email: data?.support_email || null,
      whatsapp: data?.support_whatsapp || null,
      hours: data?.support_hours || null,
    },
  };
}
