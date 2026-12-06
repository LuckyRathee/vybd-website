"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HoodieArt } from "@/components/hoodie-art";
import { findPhoto } from "@/components/product-visual";
import { formatPrice } from "@/lib/format";
import type { RackItem } from "@/lib/rack";

// Soft, unhurried springs: the hoodie glides forward and settles without bouncing.
const MOVE = {
  type: "spring",
  stiffness: 120,
  damping: 22,
  mass: 1.15,
} as const;
// The sway stays a gentle pendulum rather than a wobble.
const SWING = { type: "spring", stiffness: 60, damping: 9, mass: 1 } as const;
// Hung on the rail: drops from above and swings to rest.
const HANG = { type: "spring", stiffness: 70, damping: 8, mass: 1 } as const;

/**
 * A clothing rack: hoodies hang on a rail. The one under the cursor (or tapped,
 * or focused) swings forward and grows; its neighbours push aside; quick cursor
 * moves make the whole rack sway. Click or tap again to open the product.
 */
export function HoodieRack({
  items,
  onActiveChange,
}: {
  items: RackItem[];
  /** Told which hanger is in front (or null), e.g. to recolour the hero around it. */
  onActiveChange?: (index: number | null) => void;
}) {
  const reduce = useReducedMotion();
  // Wait for the opening intro to part before the hangers drop in.
  const [hold] = useState(() =>
    typeof document !== "undefined" && document.documentElement.dataset.intro === "play" ? 1.8 : 0,
  );
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => onActiveChange?.(active), [active, onActiveChange]);
  const [kick, setKick] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; t: number } | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerType = useRef<string>("mouse");
  // Phones have less room below the rail, so the front hoodie grows a little less there.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(
    () => () => {
      if (settle.current) clearTimeout(settle.current);
    },
    [],
  );

  const indexAt = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || items.length === 0) return null;
      const r = el.getBoundingClientRect();
      const t = ((clientX - r.left) / r.width - 0.07) / 0.86;
      if (t < -0.06 || t > 1.06) return null;
      return Math.min(items.length - 1, Math.max(0, Math.floor(Math.min(0.999, Math.max(0, t)) * items.length)));
    },
    [items.length],
  );

  function onPointerMove(e: React.PointerEvent) {
    pointerType.current = e.pointerType;
    if (e.pointerType !== "mouse") return;
    setActive(indexAt(e.clientX));

    if (reduce) return;
    // Cursor speed drives a sideways swing, like brushing past real clothes.
    const now = performance.now();
    if (last.current) {
      const dt = Math.max(16, now - last.current.t);
      const vx = (e.clientX - last.current.x) / dt; // px per ms
      const k = Math.max(-6, Math.min(6, -vx * 4));
      if (Math.abs(k) > 0.6) {
        setKick(k);
        if (settle.current) clearTimeout(settle.current);
        settle.current = setTimeout(() => setKick(0), 180);
      }
    }
    last.current = { x: e.clientX, t: now };
  }

  if (items.length === 0) return null;
  const current = active !== null ? items[active] : null;

  return (
    <div className="relative">
      {/* What is in front right now, above the rail */}
      <div className="mb-3 flex min-h-11 items-center" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {current ? (
            <motion.div
              key={current.key}
              className="max-w-full min-w-0"
              initial={reduce ? false : { opacity: 0, y: 10, rotate: -3, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={
                reduce
                  ? undefined
                  : {
                      opacity: 0,
                      y: -8,
                      scale: 0.96,
                      transition: { duration: 0.15 },
                    }
              }
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <Link
                href={productHref(current)}
                className="inline-flex max-w-full items-center gap-2 rounded-full border-[3px] border-ink bg-white text-ink py-1.5 pr-2 pl-4 shadow-hard-sm md:gap-3"
              >
                <span className="truncate font-display text-lg leading-none uppercase md:text-xl">{current.label}</span>
                <span className="shrink-0 font-mono text-sm font-bold">{formatPrice(current.design.price)}</span>
                <span className="shrink-0 rounded-full bg-red px-3 py-1 text-xs font-bold whitespace-nowrap text-white uppercase">
                  View →
                </span>
              </Link>
            </motion.div>
          ) : (
            <motion.p
              key="hint"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.1 } }}
              className="font-mono text-xs uppercase opacity-70"
            >
              Our collection
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-14 md:mx-0 md:overflow-visible md:px-0 md:pb-36">
        <div
          ref={trackRef}
          onPointerMove={onPointerMove}
          onPointerLeave={() => {
            if (pointerType.current === "mouse") setActive(null);
            last.current = null;
          }}
          className="relative mx-auto h-[18.125rem] md:h-[20.625rem]"
          style={{ minWidth: `${items.length * 104}px` }}
          aria-label="Hoodie rack"
          role="list"
        >
          {/* Rail */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-6 h-[7px] rounded-full border-[2px] border-ink bg-[linear-gradient(180deg,#d9d4ca,#8b877f_55%,#4a4743)] shadow-hard-sm"
          />
          <div
            aria-hidden
            className="absolute top-0 left-0 h-9 w-[7px] rounded-sm border-[1.5px] border-ink bg-[linear-gradient(90deg,#8b877f,#d9d4ca,#6b6862)]"
          />
          <div
            aria-hidden
            className="absolute top-0 right-0 h-9 w-[7px] rounded-sm border-[1.5px] border-ink bg-[linear-gradient(90deg,#8b877f,#d9d4ca,#6b6862)]"
          />

          {items.map((item, i) => {
            const isActive = active === i;
            const offset = active === null ? 0 : i - active;
            const dist = Math.abs(offset);
            const push = active === null || isActive ? 0 : Math.sign(offset) * (34 / Math.pow(dist, 0.75));
            const lean = active === null || isActive ? 0 : Math.sign(offset) * (5 / dist);
            const cutout = findPhoto(item.design, "cutout", item.version, item.colour);
            const href = productHref(item);

            return (
              <div
                key={item.key}
                role="listitem"
                className="absolute top-[18px] -translate-x-1/2"
                style={{
                  // Inset from the rail ends so the outermost hoodies aren't clipped.
                  left: `${7 + ((i + 0.5) / items.length) * 86}%`,
                  width: `clamp(7.5rem, ${(100 / items.length) * 1.45}%, 14.375rem)`,
                  zIndex: isActive ? 50 : 20 - dist,
                }}
              >
                {/* Drops onto the rail when the rack scrolls into view, one after another */}
                <motion.div
                  className="origin-top"
                  initial={reduce ? false : { y: -120, opacity: 0, rotate: i % 2 ? 9 : -9 }}
                  whileInView={{ y: 0, opacity: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    y: { ...HANG, delay: hold + 0.25 + i * 0.08 },
                    rotate: { ...HANG, delay: hold + 0.25 + i * 0.08 },
                    opacity: { duration: 0.25, delay: hold + 0.25 + i * 0.08 },
                  }}
                >
                  <div className="idle-sway" style={{ "--i": i } as React.CSSProperties}>
                    <motion.div
                      // Grow toward the middle of the rack: end hoodies scale inward, never off-screen.
                      style={{
                        transformOrigin: `${((i + 0.5) / items.length) * 100}% 0%`,
                      }}
                      animate={{
                        x: push,
                        y: isActive ? (wide ? 34 : 16) : 0,
                        scale: isActive ? (wide ? 1.5 : 1.28) : active === null ? 1 : 0.94,
                        rotate: lean + (isActive ? kick * 0.35 : kick),
                      }}
                      transition={reduce ? { duration: 0 } : { x: MOVE, y: MOVE, scale: MOVE, rotate: SWING }}
                    >
                      <Link
                        href={href}
                        aria-label={`${item.label}, ${formatPrice(item.design.price)}`}
                        onFocus={() => setActive(i)}
                        onBlur={() => setActive((a) => (a === i ? null : a))}
                        onPointerDown={(e) => (pointerType.current = e.pointerType)}
                        onClick={(e) => {
                          // On touch, the first tap pulls the hoodie forward; the second opens it.
                          if (pointerType.current !== "mouse" && active !== i) {
                            e.preventDefault();
                            setActive(i);
                          }
                        }}
                        className="block outline-none focus-visible:[&_.hanger]:stroke-red"
                      >
                        {cutout ? (
                          // A real cut-out brings its own hanger: hang it straight from the rail.
                          <div className="relative -mt-2.5 -ml-[7%] aspect-[3/4] w-[114%]">
                            <FloorShadow />
                            <Image
                              src={cutout.url}
                              alt=""
                              fill
                              sizes="(min-width: 768px) 320px, 180px"
                              className="object-contain object-top"
                            />
                          </div>
                        ) : (
                          <>
                            <Hanger />
                            <div className="relative -mt-1 aspect-[5/6] w-full">
                              <FloorShadow />
                              <HoodieArt
                                design={item.design}
                                version={item.version}
                                colour={item.colour}
                                className="h-full w-full"
                              />
                            </div>
                          </>
                        )}
                      </Link>
                    </motion.div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Opens the product page with this hanger's colour and version already chosen. */
function productHref(item: RackItem) {
  const q = new URLSearchParams();
  if (item.design.colours.length > 1) q.set("colour", item.colour);
  if (item.design.hasVersions && item.version === "b") q.set("version", "b");
  const qs = q.toString();
  return `/product/${item.design.slug}${qs ? `?${qs}` : ""}`;
}

/** Soft floor shadow (a gradient, not a filter, so it sits well with the paper grain). */
function FloorShadow() {
  return (
    <span
      aria-hidden
      className="absolute inset-x-[12%] -bottom-3 h-6 rounded-[50%]"
      style={{
        background: "radial-gradient(closest-side, rgba(14,14,14,0.22), transparent)",
      }}
    />
  );
}

function Hanger() {
  return (
    <svg viewBox="0 0 100 34" aria-hidden className="relative z-10 mx-auto -mb-0.5 block w-[46%] overflow-visible">
      <path
        className="hanger"
        d="M50 14 C50 8 56 6 56 2 C56 -2 50 -4 47 -1"
        fill="none"
        stroke="#0e0e0e"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        className="hanger"
        d="M50 14 L6 31 L94 31 Z"
        fill="none"
        stroke="#0e0e0e"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
