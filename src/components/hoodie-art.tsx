import { findColour, isLightHex } from "@/lib/design-helpers";
import type { Design, VersionKey } from "@/lib/types";

/**
 * Drawn stand-in for product photography until final photos are supplied
 * (docs/02, image slots). Shows the garment colour and the artwork accent of
 * the chosen version; version B is mirrored.
 */

const BODY =
  "M62 52 L28 72 Q14 80 12 98 L4 178 Q3 186 11 187 L34 190 Q41 190 42 183 L50 120 L50 196 Q50 204 58 204 L142 204 Q150 204 150 196 L150 120 L158 183 Q159 190 166 190 L189 187 Q197 186 196 178 L188 98 Q186 80 172 72 L138 52 Z";
const HOOD = "M62 52 Q58 8 100 6 Q142 8 138 52 Q120 72 100 72 Q80 72 62 52 Z";
const HOOD_INNER = "M76 48 Q78 24 100 22 Q122 24 124 48 Q112 60 100 60 Q88 60 76 48 Z";

function Motif({ slug, hex }: { slug: string; hex: string }) {
  switch (slug) {
    case "phoenix-rise":
      return (
        <g fill={hex} opacity={0.95}>
          <path d="M100 98 C80 90 58 96 40 120 C62 112 76 114 88 122 C70 124 56 136 50 152 C68 140 84 138 96 142 Z" />
          <path d="M100 98 C120 90 142 96 160 120 C138 112 124 114 112 122 C130 124 144 136 150 152 C132 140 116 138 104 142 Z" />
          <path d="M100 92 C94 104 94 130 100 168 C106 130 106 104 100 92 Z" />
        </g>
      );
    case "floral-twin":
      return (
        <g>
          <path
            d="M30 168 C70 150 96 136 120 118 C138 104 156 100 176 104"
            stroke="#2b1d17"
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          {[
            [58, 156],
            [86, 140],
            [112, 124],
            [140, 108],
            [164, 104],
            [100, 150],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`} fill={hex}>
              <circle cx={cx} cy={cy - 5} r={4} />
              <circle cx={cx + 5} cy={cy} r={4} />
              <circle cx={cx} cy={cy + 5} r={4} />
              <circle cx={cx - 5} cy={cy} r={4} />
            </g>
          ))}
        </g>
      );
    case "butterfly":
    case "lunar-butterfly":
      return (
        <g fill="none" stroke={hex} strokeWidth={2.5} strokeLinejoin="round">
          <path d="M104 96 C128 74 166 80 160 108 C156 124 130 128 108 124 Z" fill={hex} fillOpacity={0.35} />
          <path d="M108 124 C132 128 150 142 140 160 C130 172 112 156 104 134 Z" fill={hex} fillOpacity={0.25} />
          <path d="M104 92 L104 150" stroke="#e9e2d4" />
          <path d="M70 110 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#e9e2d4" stroke="none" />
        </g>
      );
    default:
      return (
        <path
          d="M100 104 l8 20 22 2 -17 14 6 22 -19 -12 -19 12 6 -22 -17 -14 22 -2 Z"
          fill={hex}
        />
      );
  }
}

export function HoodieArt({
  design,
  version = "a",
  colour,
  className = "",
}: {
  design: Design;
  version?: VersionKey;
  /** Garment colour name; defaults to the design's first colour. */
  colour?: string;
  className?: string;
}) {
  const v = design.versions.find((x) => x.key === version) ?? design.versions[0];
  const garment = findColour(design, colour);
  const light = isLightHex(garment.hex);
  const outline = light ? "#0e0e0e" : "#6e6e76";
  // Dark garments are drawn a touch lighter than black so they read on dark panels.
  const body = light ? garment.hex : garment.hex.toLowerCase() === "#0e0e0e" ? "#17171a" : garment.hex;

  return (
    <svg
      viewBox="0 0 200 210"
      role="img"
      aria-label={`${design.name}${design.hasVersions ? `, ${v.label}` : ""}, ${garment.name.toLowerCase()} hoodie. Illustration; product photo to follow.`}
      className={className}
    >
      <g transform={version === "b" ? "translate(200 0) scale(-1 1)" : undefined}>
        <path d={BODY} fill={body} stroke={outline} strokeWidth={3} strokeLinejoin="round" />
        <path d={HOOD} fill={body} stroke={outline} strokeWidth={3} strokeLinejoin="round" />
        <path d={HOOD_INNER} fill={light ? "#d8cfbe" : "#1c1c1f"} stroke={outline} strokeWidth={2.5} />
        {design.garmentType === "zipper" ? (
          <path d="M100 66 L100 202" stroke={outline} strokeWidth={2.5} />
        ) : (
          <path d="M70 150 L130 150 L138 186 L62 186 Z" fill="none" stroke={outline} strokeWidth={2.5} strokeLinejoin="round" />
        )}
        <path d="M90 66 L88 96 M110 66 L112 96" stroke={outline} strokeWidth={2.5} strokeLinecap="round" />
        <Motif slug={design.slug} hex={v.artworkHex} />
      </g>
    </svg>
  );
}
