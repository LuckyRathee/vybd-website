import "server-only";
import sharp from "sharp";
import {
  backgroundFor,
  hexToRgb,
  hslToRgb,
  readableOn,
  rgbToHex,
  rgbToHsl,
  shiftHue,
  type Palette,
} from "@/lib/palette";

/**
 * Read a palette from a product photo: the garment's fabric colour and the two
 * strongest artwork colours. Transparent pixels (cut-outs) and, for opaque
 * photos, the studio background around the edges are ignored.
 */
export async function extractPalette(input: Buffer): Promise<Palette> {
  const { data, info } = await sharp(input)
    .resize({ width: 200, height: 200, fit: "inside" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  // Studio background: the average colour along the border, if the photo is opaque.
  let edge: [number, number, number] | null = null;
  let opaqueEdge = 0,
    er = 0,
    eg = 0,
    eb = 0;
  for (let x = 0; x < W; x++)
    for (const y of [0, H - 1]) {
      const i = (y * W + x) * 4;
      if (data[i + 3] > 200) {
        opaqueEdge++;
        er += data[i];
        eg += data[i + 1];
        eb += data[i + 2];
      }
    }
  if (opaqueEdge > W) edge = [er / opaqueEdge, eg / opaqueEdge, eb / opaqueEdge];

  // Bucket pixels: all garment pixels for the base colour, saturated ones by hue for the artwork.
  const baseBuckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  // The top of a cut-out is the hanger and hook (often wood or metal): not part of the garment.
  const skipRows = Math.round(H * 0.25);
  const usable = (i: number) => {
    if (data[i + 3] < 200) return false;
    if (Math.floor(i / 4 / W) < skipRows) return false;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    return !(edge && Math.abs(r - edge[0]) + Math.abs(g - edge[1]) + Math.abs(b - edge[2]) < 40);
  };

  for (let i = 0; i < data.length; i += 4) {
    if (!usable(i)) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bb = baseBuckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bb.n++;
    bb.r += r;
    bb.g += g;
    bb.b += b;
    baseBuckets.set(key, bb);
  }
  const top = [...baseBuckets.values()].sort((x, y) => y.n - x.n)[0];
  const baseRgb = top ? [top.r / top.n, top.g / top.n, top.b / top.n] : [14, 14, 14];
  const base = rgbToHex(baseRgb as [number, number, number]);

  // Artwork: saturated pixels that are clearly not the fabric (or its shadows and folds).
  const hueBins = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    if (!usable(i)) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const [h, s, l] = rgbToHsl([r, g, b]);
    if (s < 0.25 || l < 0.1 || l > 0.94) continue;
    const [bh, bs] = rgbToHsl(baseRgb as [number, number, number]);
    const hueGap = Math.min(Math.abs(h - bh), 360 - Math.abs(h - bh));
    if (bs > 0.08 && hueGap < 25 && Math.abs(s - bs) < 0.35) continue;
    const w = s * (1 - Math.abs(l - 0.5));
    const bin = hueBins[Math.floor(h / 15) % 24];
    bin.w += w;
    bin.r += r * w;
    bin.g += g * w;
    bin.b += b * w;
  }

  // Artwork colours: the heaviest hue bins, the second at least 45° from the first.
  const ranked = hueBins
    .map((bin, i) => ({ ...bin, i }))
    .filter((bin) => bin.w > 0)
    .sort((x, y) => y.w - x.w);
  const total = ranked.reduce((n, bin) => n + bin.w, 0);
  const colourOf = (bin: (typeof ranked)[number]) => vivid(rgbToHex([bin.r / bin.w, bin.g / bin.w, bin.b / bin.w]));

  let glow1: string;
  let glow2: string;
  if (ranked.length === 0 || total < 1) {
    // No real colour in the artwork (e.g. white print on navy): lean on the garment itself.
    const [h, s] = rgbToHsl(hexToRgb(base));
    glow1 = s > 0.15 ? vivid(base) : "#c4161c";
    glow2 = shiftHue(glow1, h > 180 ? -35 : 35);
  } else {
    glow1 = colourOf(ranked[0]);
    const far = ranked.find((bin) => {
      const d = Math.abs(bin.i - ranked[0].i);
      return Math.min(d, 24 - d) >= 3 && bin.w > ranked[0].w * 0.12;
    });
    glow2 = far ? colourOf(far) : shiftHue(glow1, 35);
  }

  return { base, glow: [glow1, glow2], accent: readableOn(glow1, backgroundFor(glow1)) };
}

/** Push a colour to a glowing, saturated version of itself. */
function vivid(hex: string): string {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb(h, Math.max(s, 0.6), Math.min(0.62, Math.max(0.42, l))));
}
