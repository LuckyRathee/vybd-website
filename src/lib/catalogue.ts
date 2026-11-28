import { cacheLife } from "next/cache";
import { designs } from "@/data/designs";
import type { Design, GarmentType, Size, VersionKey } from "@/lib/types";

/**
 * The only module pages use to read the catalogue. It reads the seed file
 * today and will read the database once it exists (docs/06, docs/09).
 */

function liveDesigns(): Design[] {
  return designs
    .filter((d) => d.status === "live")
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getDesigns(garmentType?: GarmentType): Promise<Design[]> {
  "use cache";
  cacheLife("hours");
  const all = liveDesigns();
  return garmentType ? all.filter((d) => d.garmentType === garmentType) : all;
}

export async function getDesign(slug: string): Promise<Design | null> {
  "use cache";
  cacheLife("hours");
  return liveDesigns().find((d) => d.slug === slug) ?? null;
}

export function isSizeAvailable(design: Design, version: VersionKey, size: Size): boolean {
  if (design.stock === null) return true;
  return design.stock[version][size] > 0;
}

export function isSoldOut(design: Design): boolean {
  if (design.stock === null) return false;
  return Object.values(design.stock).every((sizes) =>
    Object.values(sizes).every((n) => n <= 0),
  );
}
