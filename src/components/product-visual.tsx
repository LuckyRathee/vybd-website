import Image from "next/image";
import { HoodieArt } from "@/components/hoodie-art";
import type { Design, ImageSlot, VersionKey } from "@/lib/types";

/** The photo for a slot and version, if one has been uploaded. */
export function findPhoto(design: Design, slot: ImageSlot = "front", version: VersionKey = "a") {
  const inSlot = design.images.filter((i) => i.slot === slot);
  return inSlot.find((i) => i.version === version) ?? inSlot.find((i) => i.version === null) ?? null;
}

/**
 * A product photo when one exists, otherwise the drawn placeholder.
 * Photos fill the nearest positioned parent, so wrappers need `relative` and
 * `overflow-hidden`. `artClassName` sizes the drawing.
 */
export function ProductVisual({
  design,
  version = "a",
  slot = "front",
  sizes,
  priority = false,
  artClassName = "",
}: {
  design: Design;
  version?: VersionKey;
  slot?: ImageSlot;
  sizes: string;
  priority?: boolean;
  artClassName?: string;
}) {
  const photo = findPhoto(design, slot, version);
  if (photo) {
    return <Image src={photo.url} alt={photo.alt} fill sizes={sizes} priority={priority} className="object-cover" />;
  }
  return <HoodieArt design={design} version={version} className={artClassName} />;
}
