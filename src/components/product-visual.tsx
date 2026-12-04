import Image from "next/image";
import { HoodieArt } from "@/components/hoodie-art";
import type { Design, ImageSlot, VersionKey } from "@/lib/types";

/**
 * The best photo for a slot, version and colour, if one has been uploaded:
 * an exact colour match first, then a photo marked for every colour.
 */
export function findPhoto(design: Design, slot: ImageSlot = "front", version: VersionKey = "a", colour?: string) {
  const want = colour ?? design.colour.name;
  // Never borrow another colour's photo: only this colour's, or one marked for all colours.
  const inSlot = design.images.filter(
    (i) => i.slot === slot && (i.version === version || i.version === null) && (i.colour === want || i.colour === null),
  );
  const score = (i: (typeof inSlot)[number]) => (i.colour === want ? 0 : 2) + (i.version === version ? 0 : 1);
  return [...inSlot].sort((a, b) => score(a) - score(b))[0] ?? null;
}

/**
 * A product photo when one exists, otherwise the drawn placeholder.
 * Photos fill the nearest positioned parent, so wrappers need `relative` and
 * `overflow-hidden`. `artClassName` sizes the drawing.
 */
export function ProductVisual({
  design,
  version = "a",
  colour,
  slot = "front",
  sizes,
  priority = false,
  artClassName = "",
}: {
  design: Design;
  version?: VersionKey;
  colour?: string;
  slot?: ImageSlot;
  sizes: string;
  priority?: boolean;
  artClassName?: string;
}) {
  const photo = findPhoto(design, slot, version, colour);
  if (photo) {
    // Shown whole (contain), with breathing room, so cut-outs and studio shots both sit well on the panel.
    return <Image src={photo.url} alt={photo.alt} fill sizes={sizes} priority={priority} className="object-contain p-[6%]" />;
  }
  return <HoodieArt design={design} version={version} colour={colour} className={artClassName} />;
}
