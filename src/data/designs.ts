import type { Design, GarmentColour } from "@/lib/types";

/**
 * Seed catalogue, used only when Supabase is not configured (local runs
 * without a database). Mirrors the product list in docs/02. Prices are null
 * until set in the admin; the real catalogue lives in the database.
 */
const BLACK: GarmentColour = { name: "Black", hex: "#0e0e0e" };
const OFF_WHITE: GarmentColour = { name: "Off-white", hex: "#efe7d8" };
const MAROON: GarmentColour = { name: "Maroon", hex: "#5a1622" };
const NAVY: GarmentColour = { name: "Navy", hex: "#1d2a48" };
const PINK: GarmentColour = { name: "Pink", hex: "#e7b6c9" };
const CREAM: GarmentColour = { name: "Cream", hex: "#efe2c4" };

function design(d: Omit<Design, "colour" | "nameIsPlaceholder" | "images" | "stock" | "price" | "printMethod" | "sizes" | "compareAtPrice"> & Partial<Design>): Design {
  return {
    nameIsPlaceholder: false,
    printMethod: null,
    price: null,
    compareAtPrice: null,
    stock: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: [],
    colour: d.colours[0],
    ...d,
  };
}

export const designs: Design[] = [
  design({
    slug: "phoenix-rise",
    name: "Phoenix Rise",
    description: "A red phoenix spreads across the chest, with its wings carried onto the sleeves.",
    garmentType: "pullover",
    colours: [BLACK],
    hasVersions: true,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#c4161c" },
      { key: "b", label: "Version B", artworkHex: "#c4161c" },
    ],
    status: "live",
    sortOrder: 1,
  }),
  design({
    slug: "floral-twin",
    name: "Floral Twin",
    description: "A blossom branch runs across the front and down the sleeves, on an off-white zip hoodie.",
    garmentType: "zipper",
    colours: [OFF_WHITE],
    hasVersions: true,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#c4161c" },
      { key: "b", label: "Version B", artworkHex: "#c4161c" },
    ],
    status: "live",
    sortOrder: 2,
  }),
  design({
    slug: "heartlink",
    name: "Heartlink",
    description: "A thorn-drawn heart across the back, with thorn lines down the sleeves.",
    garmentType: null,
    colours: [MAROON],
    hasVersions: true,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#e9e2d4" },
      { key: "b", label: "Version B", artworkHex: "#e9e2d4" },
    ],
    status: "draft",
    sortOrder: 3,
  }),
  design({
    slug: "butterfly",
    name: "Butterfly",
    description: "Half a butterfly on each version, painted in blue on one and violet on the other, with small star details.",
    garmentType: "pullover",
    colours: [BLACK],
    hasVersions: true,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#5c7cfa" },
      { key: "b", label: "Version B", artworkHex: "#a784ff" },
    ],
    status: "live",
    sortOrder: 4,
  }),
  design({
    slug: "lunar-butterfly",
    name: "Lunar Butterfly",
    description: "A purple and silver butterfly wing on the front, with silver lines down the sleeves.",
    garmentType: "pullover",
    colours: [BLACK],
    hasVersions: false,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#8b5cf6" },
      { key: "b", label: "Version B", artworkHex: "#8b5cf6" },
    ],
    status: "live",
    sortOrder: 5,
  }),
  design({
    slug: "vybd-varsity",
    name: "VYBD Varsity",
    description: "A navy zip hoodie with a collegiate VYBD crest and laurel on the chest, and white stripes on the sleeves.",
    garmentType: "zipper",
    colours: [NAVY],
    hasVersions: false,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#f3eee4" },
      { key: "b", label: "Version B", artworkHex: "#f3eee4" },
    ],
    status: "live",
    sortOrder: 6,
  }),
  design({
    slug: "graffiti-play",
    name: "Graffiti Play",
    description: "A zip hoodie with hand-painted VYBD lettering on the chest and doodles down the sleeves.",
    garmentType: "zipper",
    colours: [BLACK, PINK, CREAM],
    hasVersions: false,
    versions: [
      { key: "a", label: "Version A", artworkHex: "#f2c94c" },
      { key: "b", label: "Version B", artworkHex: "#f2c94c" },
    ],
    status: "live",
    sortOrder: 7,
  }),
];
