/**
 * Product colour palettes and the page themes built from them. Pure colour
 * maths, safe on the server and in the browser. Reading a palette out of a
 * photo lives in palette-extract.ts (server only).
 */

/** Colours read from one product photo. */
export type Palette = {
  /** Garment fabric colour (the most common colour of the hoodie). */
  base: string;
  /** The two strongest artwork colours, most prominent first. */
  glow: [string, string];
  /** Artwork colour adjusted to read clearly on the dark themed background. */
  accent: string;
  /** Set when staff adjusted the colours by hand. */
  manual?: boolean;
};

/** CSS-ready theme for a product page or the home hero. */
export type Theme = {
  /** Page background behind the product. */
  bg: string;
  glow1: string;
  glow2: string;
  accent: string;
};

type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const c = (v: number) =>
    Math.round(Math.max(0, Math.min(255, v)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const R = r / 255,
    G = g / 255,
    B = b / 255;
  const max = Math.max(R, G, B),
    min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s, l];
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Mix two colours; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a),
    y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

function luminance(hex: string): number {
  const ch = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio between two colours (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Lighten a colour step by step until it reads on the given background. */
export function readableOn(colour: string, bg: string, ratio = 4.5): string {
  const [h, s, l0] = rgbToHsl(hexToRgb(colour));
  for (let l = Math.max(l0, 0.35); l <= 0.96; l += 0.03) {
    const c = rgbToHex(hslToRgb(h, Math.min(s, 0.9), l));
    if (contrast(c, bg) >= ratio) return c;
  }
  return "#f3eee4";
}

/** Brand fallback when a design has no photo yet. */
export const BRAND_THEME: Theme = { bg: "#141013", glow1: "#c4161c", glow2: "#6a3be0", accent: "#ff6b6f" };

/** Very dark background tinted toward the artwork, so every page feels like its own room. */
export function backgroundFor(glow: string): string {
  return mix("#0b0a0c", glow, 0.16);
}

/** Theme for one product version, from its photo palette or its drawn artwork colour. */
export function themeFrom(palette: Palette | null | undefined, fallbackHex?: string): Theme {
  if (!palette) {
    if (!fallbackHex) return BRAND_THEME;
    const bg = backgroundFor(fallbackHex);
    return { bg, glow1: fallbackHex, glow2: shiftHue(fallbackHex, 40), accent: readableOn(fallbackHex, glassOver(bg, fallbackHex)) };
  }
  const bg = backgroundFor(palette.glow[0]);
  return { bg, glow1: palette.glow[0], glow2: palette.glow[1], accent: readableOn(palette.accent, glassOver(bg, palette.glow[0])) };
}

/**
 * The brightest spot text can sit on: frosted glass over the main glow. Accent
 * text is checked against this, not the dark page, so it stays readable everywhere.
 */
function glassOver(bg: string, glow: string): string {
  return mix(mix(mix(bg, glow, 0.55), bg, 0.42), "#ffffff", 0.06);
}

/** Rotate a colour round the colour wheel; used to invent a second glow when the art has one colour. */
export function shiftHue(hex: string, degrees: number): string {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb((h + degrees + 360) % 360, s, Math.min(0.75, l + 0.08)));
}

/** CSS custom properties for a theme, to spread into a style attribute. */
export function themeVars(t: Theme): Record<string, string> {
  return { "--t-bg": t.bg, "--t-glow1": t.glow1, "--t-glow2": t.glow2, "--t-accent": t.accent };
}

/** Validate a palette read back from the database. */
export function parsePalette(v: unknown): Palette | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  const hex = (x: unknown) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x);
  if (!hex(p.base) || !hex(p.accent) || !Array.isArray(p.glow) || !hex(p.glow[0]) || !hex(p.glow[1])) return null;
  return {
    base: p.base as string,
    glow: [p.glow[0] as string, p.glow[1] as string],
    accent: p.accent as string,
    manual: p.manual === true,
  };
}
