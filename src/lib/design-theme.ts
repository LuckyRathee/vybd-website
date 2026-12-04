import { BRAND_THEME, mix, themeFrom, type Palette, type Theme } from "@/lib/palette";
import type { Design, VersionKey } from "@/lib/types";

/**
 * The palette for one version (and colour) of a design: from its cut-out or
 * front photo, preferring colours staff adjusted by hand.
 */
export function paletteFor(design: Design, version: VersionKey, colour?: string): Palette | null {
  const candidates = design.images.filter(
    (i) =>
      (i.slot === "cutout" || i.slot === "front") &&
      i.palette &&
      i.version === version &&
      (i.colour === null || !colour || i.colour === colour),
  );
  const rank = (i: (typeof candidates)[number]) =>
    (i.palette?.manual ? 0 : 10) + (i.slot === "cutout" ? 0 : 1) + (colour && i.colour === colour ? 0 : 2);
  const best = [...candidates].sort((x, y) => rank(x) - rank(y))[0];
  return best?.palette ?? null;
}

/** Page theme for one version of a design; falls back to its drawn artwork colour. */
export function themeFor(design: Design, version: VersionKey, colour?: string): Theme {
  const artwork = design.versions.find((v) => v.key === version)?.artworkHex;
  return themeFrom(paletteFor(design, version, colour), artwork);
}

/** One theme per live design version, for the mixed home hero. */
export function heroThemes(designs: Design[]): Theme[] {
  const out: Theme[] = [];
  for (const d of designs) {
    out.push(themeFor(d, "a"));
    if (d.hasVersions) out.push(themeFor(d, "b"));
  }
  return out.length ? out : [BRAND_THEME];
}

/** A theme that blends all the given themes: a dark base tinted by the average glow. */
export function blendThemes(themes: Theme[]): Theme {
  if (themes.length === 0) return BRAND_THEME;
  let bg = themes[0].bg;
  themes.slice(1).forEach((t, i) => (bg = mix(bg, t.bg, 1 / (i + 2))));
  return { bg, glow1: themes[0].glow1, glow2: themes[themes.length - 1].glow2, accent: "#ff6b6f" };
}
