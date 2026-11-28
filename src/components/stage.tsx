import type { ReactNode } from "react";

/**
 * Dark display panel for product art: a spotlight in the artwork colour,
 * a halftone dot field and an optional huge outlined word behind the piece.
 */
export function Stage({
  glow = "#c4161c",
  word,
  className = "",
  children,
}: {
  glow?: string;
  word?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`@container relative isolate overflow-hidden bg-ink ${className}`}>
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ background: `radial-gradient(60% 55% at 50% 48%, ${glow}66 0%, ${glow}1f 45%, transparent 75%)` }}
      />
      <div aria-hidden className="halftone absolute inset-0 -z-10" />
      {word && (
        <span
          aria-hidden
          className="outline-text pointer-events-none absolute inset-x-0 bottom-[-0.1em] -z-10 text-center font-display leading-[0.8] whitespace-nowrap text-paper/15 uppercase select-none"
          style={{ fontSize: `min(32cqw, ${(200 / Math.max(word.length, 1)).toFixed(1)}cqw)` }}
        >
          {word}
        </span>
      )}
      {children}
    </div>
  );
}
