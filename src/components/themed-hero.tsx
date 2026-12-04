"use client";

import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { HoodieRack } from "@/components/hoodie-rack";
import { themeVars, type Theme } from "@/lib/palette";
import type { RackItem } from "@/lib/rack";

/**
 * Home hero in the colours of the whole line-up: one soft light per design
 * version drifts behind the headline and the rack. Bringing a hoodie forward
 * on the rack washes the hero in that hoodie's colours.
 */
export function ThemedHero({
  mixed,
  lights,
  rack,
  rackThemes,
  badge,
  children,
}: {
  /** Blend of every design's colours: the resting look. */
  mixed: Theme;
  /** One theme per design version, each drawn as a drifting light. */
  lights: Theme[];
  rack: RackItem[];
  /** Theme for each rack hanger, same order as `rack`. */
  rackThemes: Theme[];
  badge?: ReactNode;
  children: ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const onActive = useCallback((i: number | null) => setActive(i), []);
  const focus = active !== null ? rackThemes[active] : null;
  const theme = focus ?? mixed;

  return (
    <section className="themed relative isolate overflow-hidden" style={themeVars(theme) as CSSProperties}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {lights.slice(0, 10).map((t, i) => (
          <div
            key={i}
            className="glow-blob size-[34vw] max-w-[460px] transition-opacity duration-700"
            style={{
              background: i % 2 ? t.glow2 : t.glow1,
              left: `${((i * 37) % 90) - 8}%`,
              top: `${((i * 53) % 70) - 10}%`,
              animationDelay: `${-i * 3.1}s`,
              animationDuration: `${14 + (i % 4) * 3}s`,
              opacity: focus ? 0.12 : 0.42,
            }}
          />
        ))}
        {/* The hoodie in front floods the hero with its own colours */}
        <div
          className="glow-blob top-[5%] left-[15%] size-[55vw] max-w-[760px] transition-opacity duration-700"
          style={{ background: "var(--t-glow1)", opacity: focus ? 0.6 : 0 }}
        />
        <div
          className="glow-blob right-[0%] bottom-[-10%] size-[45vw] max-w-[620px] transition-opacity duration-700"
          style={{ background: "var(--t-glow2)", opacity: focus ? 0.5 : 0, animationDelay: "-6s" }}
        />
        <div className="halftone absolute inset-0 opacity-60" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(0_0_0/0.4))]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-6 md:px-6 md:pt-12">
        {children}
        {rack.length > 0 && (
          <div className="relative mt-10 md:mt-14">
            {badge}
            <HoodieRack items={rack} onActiveChange={onActive} />
          </div>
        )}
      </div>
    </section>
  );
}
