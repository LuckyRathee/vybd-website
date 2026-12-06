"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HoodieRack } from "@/components/hoodie-rack";
import { themeVars, type Theme } from "@/lib/palette";
import type { RackItem } from "@/lib/rack";

/** Height of the sticky site header (announcement bar + nav + border). */
/** The sticky header's height (it grows on very large screens). */
const headerHeight = () => document.querySelector("header")?.getBoundingClientRect().height ?? 99;
/** Point in the hero's scroll where the rack has taken over the screen (step two). */
const RACK_STEP = 0.62;

/**
 * Home hero as a dark shop window, played in two scroll steps:
 * 1. headline and rack;
 * 2. first scroll: the headline slides away and the rack takes the screen;
 * then the next scroll moves on to the rest of the page.
 *
 * Every hoodie is lit from behind by its own colour; bringing one forward turns
 * its light up and washes the top of the hero in its colours.
 */
export function ThemedHero({
  mixed,
  rack,
  rackThemes,
  badge,
  children,
}: {
  /** Resting look before anything is picked. */
  mixed: Theme;
  rack: RackItem[];
  /** Theme for each rack hanger, same order as `rack`. */
  rackThemes: Theme[];
  badge?: ReactNode;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  // The pinned two-step scene is a desktop thing; phones scroll the hero naturally.
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const staged = desktop && !reduce;
  const [active, setActive] = useState<number | null>(null);
  const onActive = useCallback((i: number | null) => setActive(i), []);
  const focus = active !== null ? rackThemes[active] : null;
  const n = rack.length;

  const sectionRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const rackRef = useRef<HTMLDivElement>(null);
  // Scroll positions of the three steps, measured from the page.
  const [stops, setStops] = useState({ start: 0, rack: 1, end: 2, lift: 300, wide: false });

  useEffect(() => {
    const measure = () => {
      const el = sectionRef.current;
      if (!el) return;
      const wide = window.matchMedia("(min-width: 768px)").matches;
      const HEADER = headerHeight();
      const top = el.getBoundingClientRect().top + window.scrollY - HEADER;
      // The scene stays pinned until here; after it, the rest of the page scrolls in.
      const pinnedUntil = top + el.offsetHeight - (window.innerHeight - HEADER);
      setStops({
        start: top,
        rack: top + (pinnedUntil - top) * RACK_STEP,
        // Next section's top just under the header.
        end: top + el.offsetHeight,
        lift: liftFor(rackRef.current, window.innerHeight - HEADER, wide),
        wide,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (sectionRef.current) ro.observe(sectionRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Scene progress: 0 at the top, 1 once the rack has fully taken over.
  const { scrollY } = useScroll();
  const progress = useTransform(scrollY, (y) =>
    staged ? Math.min(1, Math.max(0, (y - stops.start) / Math.max(1, stops.rack - stops.start))) : 0,
  );
  const headOpacity = useTransform(progress, [0, 0.7], [1, 0]);
  const headY = useTransform(progress, [0, 1], [0, -80]);
  const rackY = useTransform(progress, (p) => -p * stops.lift);
  const rackScale = useTransform(progress, [0, 1], [1, stops.wide ? 1.12 : 1]);
  const hintOpacity = useTransform(progress, [0.8, 1], [0, 1]);

  // "See the rack" buttons jump straight to step two.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest("[data-go-rack]");
      if (!link) return;
      // Caught before the link's own navigation, which would jump to the wrong spot.
      e.preventDefault();
      e.stopPropagation();
      if (!staged) rackRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      else window.scrollTo({ top: stops.rack, behavior: "smooth" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [reduce, staged, stops.rack]);

  // Step scrolling: inside the hero, one wheel turn, swipe or key press moves a whole step.
  useEffect(() => {
    if (!staged) return;
    let busy = false;
    let touchY: number | null = null;
    const near = (a: number, b: number) => Math.abs(a - b) < 40;

    const go = (dir: 1 | -1): boolean => {
      // Hold still while the opening intro covers the page.
      if (document.documentElement.dataset.intro === "play") return false;
      const y = window.scrollY;
      const { start, rack: mid, end } = stops;
      let to: number | null = null;
      if (dir === 1) {
        if (y < mid - 4) to = mid;
        else if (y < end - 4) to = end;
      } else {
        if (near(y, end) || (y > mid + 4 && y < end)) to = mid;
        else if (y > start + 4 && y <= mid + 4) to = start;
      }
      if (to === null) return false;
      busy = true;
      window.scrollTo({ top: to, behavior: "smooth" });
      window.setTimeout(() => (busy = false), 850);
      return true;
    };

    const inScene = () => window.scrollY < stops.end + 4;

    const onWheel = (e: WheelEvent) => {
      if (!inScene() || Math.abs(e.deltaY) < 4 || e.ctrlKey) return;
      if (busy) {
        e.preventDefault();
        return;
      }
      if (go(e.deltaY > 0 ? 1 : -1)) e.preventDefault();
    };
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? null);
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null || !inScene()) return;
      const dy = touchY - (e.touches[0]?.clientY ?? touchY);
      if (busy) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (Math.abs(dy) > 24) {
        // Let sideways swipes scroll the rack itself.
        if (go(dy > 0 ? 1 : -1) && e.cancelable) e.preventDefault();
        touchY = null;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (!inScene()) return;
      const down = ["ArrowDown", "PageDown", " "].includes(e.key) && !e.shiftKey;
      const up = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
      if ((down || up) && (busy || go(down ? 1 : -1))) e.preventDefault();
    };

    // Ready for the next step as soon as the smooth scroll lands (the timer above is a fallback).
    const onScrollEnd = () => (busy = false);

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [staged, stops]);

  return (
    <section
      ref={sectionRef}
      className={`themed relative isolate overflow-clip ${reduce ? "" : "md:h-[200svh]"}`}
      style={{ ...themeVars(focus ?? mixed), backgroundColor: "#0c0b0d" } as CSSProperties}
    >
      <div
        className={`relative pb-6 md:pb-0 ${reduce ? "" : "md:sticky md:top-[var(--header-h)] md:h-[calc(100svh-var(--header-h))] md:overflow-clip"}`}
      >
        {/* Top wash: neutral at rest, the picked hoodie's colours when one is in front */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div
            className="absolute inset-x-0 top-0 h-[70%] transition-opacity duration-700"
            style={{
              background: "radial-gradient(70% 90% at 30% 0%, var(--t-glow1), transparent 70%)",
              opacity: focus ? 0.35 : 0.12,
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_45%,rgb(0_0_0/0.55))]" />
        </div>

        <div className="relative mx-auto max-w-[105rem] px-4 pt-6 md:px-6 xl:px-10 md:pt-12">
          <motion.div ref={headRef} style={{ opacity: headOpacity, y: headY }}>
            {children}
          </motion.div>
          {n > 0 && (
            <motion.div
              ref={rackRef}
              id="rack"
              className="relative mt-10 origin-top md:mt-14"
              style={{ y: rackY, scale: rackScale }}
            >
              {badge}
              {/* One coloured spotlight behind each hanger (desktop: lined up with the hoodies) */}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-6 -z-10 hidden h-[25rem] md:block">
                {rackThemes.map((t, i) => {
                  const on = active === i;
                  return (
                    <div
                      key={i}
                      className="absolute top-0 h-full -translate-x-1/2 rounded-[50%] transition-all duration-700"
                      style={{
                        left: `${7 + ((i + 0.5) / n) * 86}%`,
                        width: `${(100 / n) * (on ? 3.2 : 2.1)}%`,
                        background: `radial-gradient(closest-side, ${t.glow1} 0%, ${t.glow1}99 40%, transparent 100%)`,
                        filter: "blur(22px)",
                        opacity: active === null ? 0.8 : on ? 1 : 0.22,
                      }}
                    />
                  );
                })}
              </div>
              {/* Phones: the rack scrolls, so the lights become one soft band of every colour */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-[-16px] top-16 -z-10 h-[16.25rem] opacity-50 blur-[40px] md:hidden"
                style={{
                  background: `linear-gradient(90deg, ${rackThemes.map((t, i) => `${t.glow1} ${Math.round((i / Math.max(n - 1, 1)) * 100)}%`).join(", ")})`,
                }}
              />
              <HoodieRack items={rack} onActiveChange={onActive} />
            </motion.div>
          )}
        </div>

        {/* Step two: a nudge that there is more below */}
        {staged && (
          <motion.p
            aria-hidden
            style={{ opacity: hintOpacity }}
            className="pointer-events-none absolute inset-x-0 bottom-5 text-center font-mono text-[0.6875rem] tracking-[0.2em] uppercase opacity-70"
          >
            Next: the drop ↓
          </motion.p>
        )}
      </div>
    </section>
  );
}

/** How far the rack moves up in step two so it sits centred in the screen below the header. */
function liftFor(rack: HTMLElement | null, available: number, wide: boolean): number {
  if (!rack) return 300;
  // Visible rack: name tag + rail + hoodies, without the room kept for the enlarged hoodie.
  const visible = (rack.offsetHeight - (wide ? 144 : 56)) * (wide ? 1.12 : 1);
  const target = Math.max(12, (available - visible) / 2);
  return Math.max(0, rack.offsetTop - target);
}
