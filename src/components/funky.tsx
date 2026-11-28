import type { ReactNode } from "react";

/**
 * Expressive type pieces layered over the layout (docs/04, "Funky type").
 * All are decorative; any meaning they carry is also present in plain text.
 */

/** Text running round a circle, slowly turning. */
export function SpinBadge({
  text,
  center = "✦",
  size = 120,
  tone = "red",
  className = "",
}: {
  text: string;
  center?: ReactNode;
  size?: number;
  tone?: "red" | "ink" | "violet";
  className?: string;
}) {
  const fills = {
    red: { bg: "#c4161c", fg: "#f3eee4" },
    ink: { bg: "#0e0e0e", fg: "#f3eee4" },
    violet: { bg: "#a784ff", fg: "#0e0e0e" },
  }[tone];
  const id = `spin-${text.replace(/[^a-z0-9]/gi, "").slice(0, 16)}-${tone}`;
  return (
    <div
      aria-hidden
      className={`shrink-0 rounded-full border-[3px] border-ink shadow-hard-sm ${className || "relative"}`}
      style={{ width: size, height: size, background: fills.bg }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-spin-slow">
        <defs>
          <path id={id} d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" />
        </defs>
        <text fill={fills.fg} style={{ fontFamily: "var(--font-mono)", fontSize: 8.6, fontWeight: 700 }}>
          <textPath href={`#${id}`} textLength={222} lengthAdjust="spacingAndGlyphs">
            {text}
          </textPath>
        </text>
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-display text-2xl"
        style={{ color: fills.fg }}
      >
        {center}
      </span>
    </div>
  );
}

/** Hand-lettered note in marker, with an optional drawn arrow. */
export function Scribble({
  children,
  arrow = "none",
  rotate = -5,
  tone = "red",
  className = "",
}: {
  children: ReactNode;
  arrow?: "down" | "left" | "right" | "none";
  tone?: "red" | "violet" | "blue" | "ink" | "paper";
  rotate?: number;
  className?: string;
}) {
  const arrows = {
    down: "M10 4 C 26 14, 30 30, 20 48 M12 38 L20 49 L28 40",
    left: "M50 10 C 36 2, 18 6, 6 20 M6 8 L5 21 L18 22",
    right: "M4 10 C 18 2, 36 6, 48 20 M48 8 L49 21 L36 22",
  } as const;
  return (
    <span
      aria-hidden
      className={`pointer-events-none inline-flex items-start gap-1 font-marker select-none ${toneText[tone]} ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {arrow === "left" && <Arrow d={arrows.left} />}
      <span className="leading-none">{children}</span>
      {(arrow === "down" || arrow === "right") && <Arrow d={arrows[arrow]} />}
    </span>
  );
}

const toneText = {
  red: "text-red",
  violet: "text-violet-ink",
  blue: "text-blue-ink",
  ink: "text-ink",
  paper: "text-paper",
} as const;

function Arrow({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 54 54" className="mt-1 size-9 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** Huge hollow word used as a background graphic. */
export function OutlineWord({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden className={`outline-text pointer-events-none block font-display leading-[0.8] uppercase select-none ${className}`}>
      {children}
    </span>
  );
}
