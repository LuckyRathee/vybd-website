/**
 * Garment colours a design can be made in. Hex values drive swatches and the
 * drawn placeholders; adjust them to match the real fabric once photographed.
 */
export const GARMENT_COLOURS = {
  Black: "#0e0e0e",
  Charcoal: "#2b2b2e",
  "Off-white": "#efe7d8",
  Cream: "#efe2c4",
  Pink: "#e7b6c9",
  Maroon: "#5a1622",
  Navy: "#1d2a48",
} as const;

export type GarmentColourName = keyof typeof GARMENT_COLOURS;

export const GARMENT_COLOUR_NAMES = Object.keys(GARMENT_COLOURS) as GarmentColourName[];

/** Short code for SKUs, e.g. "Off-white" -> "OFFWHITE". */
export function colourCode(name: string) {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
