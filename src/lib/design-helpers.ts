import type { Design, DesignVersion, GarmentColour, Size, VersionKey } from "@/lib/types";

/**
 * Small helpers shared by the shop, bag and checkout. Safe to use in browser
 * components (no server imports).
 */

/** Versions a customer can choose: both for paired designs, only A for single hoodies. */
export function activeVersions(design: Design): DesignVersion[] {
  return design.hasVersions ? [...design.versions] : [design.versions[0]];
}

export function findColour(design: Design, name: string | null | undefined): GarmentColour {
  return design.colours.find((c) => c.name === name) ?? design.colour;
}

/** Units that can be bought right now for one colour, version and size. */
export function availableQty(design: Design, colour: string, version: VersionKey, size: Size): number {
  if (design.stock === null) return Number.POSITIVE_INFINITY;
  return design.stock[colour]?.[version]?.[size] ?? 0;
}

export function isAvailable(design: Design, colour: string, version: VersionKey, size: Size): boolean {
  return availableQty(design, colour, version, size) > 0;
}

export function isSoldOut(design: Design): boolean {
  if (design.stock === null) return false;
  return Object.values(design.stock).every((byVersion) =>
    Object.values(byVersion).every((bySize) => Object.values(bySize).every((n) => n <= 0)),
  );
}

/** Text describing a chosen hoodie, e.g. "Version A · Black · Size M"; skips parts that don't vary. */
export function variantLabel(design: Design, colour: string, version: VersionKey, size: Size): string {
  const parts: string[] = [];
  if (design.hasVersions) parts.push(design.versions.find((v) => v.key === version)?.label ?? "");
  if (!design.hasVersions || design.colours.length > 1) parts.push(colour);
  parts.push(`Size ${size}`);
  return parts.filter(Boolean).join(" · ");
}

/** Relative luminance check, used to pick outline colours for drawings. */
export function isLightHex(hex: string): boolean {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/** Light panel behind photos of dark garments, dark panel otherwise (drawings always sit on dark). */
export function stageTone(design: Design, colour: string | undefined, hasPhoto: boolean): "dark" | "light" {
  if (!hasPhoto) return "dark";
  return isLightHex(findColour(design, colour).hex) ? "dark" : "light";
}

/** Product page link that opens on this colour and version, so a reload keeps the same artwork. */
export function productHref(design: Design, colour: string, version: VersionKey): string {
  const q = new URLSearchParams();
  if (design.colours.length > 1) q.set("colour", colour);
  if (design.hasVersions && version === "b") q.set("version", "b");
  const qs = q.toString();
  return `/product/${design.slug}${qs ? `?${qs}` : ""}`;
}

/** True when both versions can be bought in the same colour right now, i.e. a pair is really on offer. */
export function pairInStock(design: Design): boolean {
  if (!design.hasVersions) return false;
  return design.colours.some(
    (c) =>
      design.sizes.some((s) => availableQty(design, c.name, "a", s) > 0) &&
      design.sizes.some((s) => availableQty(design, c.name, "b", s) > 0),
  );
}
