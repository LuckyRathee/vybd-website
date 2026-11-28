import type { Design } from "@/lib/types";

/**
 * Seed catalogue for development. Replaced by the database (docs/06).
 *
 * Only facts recorded as Decided in docs/12 are filled in. Everything still
 * open is null or marked as a placeholder:
 * - prices (Q12), stock (Q13), version names (Q9)
 * - the butterfly design's name (Q7)
 * - Heartlink's colour (Q4) and garment type (Q8), so it stays in draft
 * - taglines (Q3) are deliberately left out
 */
const BLACK = { name: "Black", hex: "#0e0e0e" };
const OFF_WHITE = { name: "Off-white", hex: "#efe7d8" };

export const designs: Design[] = [
  {
    slug: "phoenix-rise",
    name: "Phoenix Rise",
    nameIsPlaceholder: false,
    description:
      "A red phoenix spreads across the chest, with its wings carried onto the sleeves.",
    garmentType: "pullover",
    printMethod: null,
    colour: BLACK,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#c4161c" },
      { key: "b", label: "Version B", artworkHex: "#c4161c" },
    ],
    price: null,
    status: "live",
    sortOrder: 1,
    stock: null,
    images: [],
  },
  {
    slug: "floral-twin",
    name: "Floral Twin",
    nameIsPlaceholder: false,
    description:
      "A blossom branch runs across the front and down the sleeves, on an off-white zip hoodie.",
    garmentType: "zipper",
    printMethod: null,
    colour: OFF_WHITE,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#c4161c" },
      { key: "b", label: "Version B", artworkHex: "#c4161c" },
    ],
    price: null,
    status: "live",
    sortOrder: 2,
    stock: null,
    images: [],
  },
  {
    slug: "butterfly",
    name: "Butterfly",
    nameIsPlaceholder: true,
    description:
      "A single butterfly wing in fine brushed lines, with small star details.",
    garmentType: "pullover",
    printMethod: null,
    colour: BLACK,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#5c7cfa" },
      { key: "b", label: "Version B", artworkHex: "#a784ff" },
    ],
    price: null,
    status: "live",
    sortOrder: 3,
    stock: null,
    images: [],
  },
  {
    slug: "heartlink",
    name: "Heartlink",
    nameIsPlaceholder: false,
    description: "A thorn-drawn heart across the front.",
    garmentType: null,
    printMethod: null,
    colour: BLACK,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#e9e2d4" },
      { key: "b", label: "Version B", artworkHex: "#e9e2d4" },
    ],
    price: null,
    status: "draft",
    sortOrder: 4,
    stock: null,
    images: [],
  },
];
