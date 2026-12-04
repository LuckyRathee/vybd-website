"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Phone menu: opens under the button, closes on Escape, on a tap outside and
 * whenever the page changes.
 */
export function MobileMenu({ items }: { items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // A page change closes the menu.
  const isOpen = open && openedOn === pathname;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [isOpen]);

  return (
    <div ref={root} className="relative md:hidden">
      <button
        ref={button}
        type="button"
        aria-label={isOpen ? "Close menu" : "Menu"}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        onClick={() => {
          setOpenedOn(pathname);
          setOpen((o) => !(o && openedOn === pathname));
        }}
        className="flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-white shadow-hard-sm active:translate-x-px active:translate-y-px active:shadow-none"
      >
        <span aria-hidden className="relative block h-3.5 w-4">
          <span
            className={`absolute inset-x-0 top-0 h-[2.5px] bg-ink transition-transform duration-200 ${isOpen ? "translate-y-[5.5px] rotate-45" : ""}`}
          />
          <span
            className={`absolute inset-x-0 top-[5.5px] h-[2.5px] bg-ink transition-opacity duration-150 ${isOpen ? "opacity-0" : ""}`}
          />
          <span
            className={`absolute inset-x-0 top-[11px] h-[2.5px] bg-ink transition-transform duration-200 ${isOpen ? "-translate-y-[5.5px] -rotate-45" : ""}`}
          />
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.94, rotate: -1.5 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 mt-3 w-56 rounded-2xl border-[3px] border-ink bg-white p-2 shadow-hard"
          >
            {items.map((item, i) => (
              <motion.div
                key={item.href}
                initial={reduce ? false : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 + i * 0.04, duration: 0.2 }}
              >
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="flex min-h-12 items-center justify-between rounded-lg px-3 font-bold uppercase hover:bg-ink hover:text-paper aria-[current=page]:text-red"
                >
                  {item.label}
                  <span aria-hidden>→</span>
                </Link>
              </motion.div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Shown while the menu loads on pages built ahead of time (it needs the current
 * address, which is only known in the browser): the same closed button.
 */
export function MobileMenuPlaceholder() {
  return (
    <div className="relative md:hidden">
      <button
        type="button"
        aria-label="Menu"
        disabled
        className="flex size-11 items-center justify-center rounded-[10px] border-[3px] border-ink bg-white shadow-hard-sm"
      >
        <span aria-hidden className="relative block h-3.5 w-4">
          <span className="absolute inset-x-0 top-0 h-[2.5px] bg-ink" />
          <span className="absolute inset-x-0 top-[5.5px] h-[2.5px] bg-ink" />
          <span className="absolute inset-x-0 top-[11px] h-[2.5px] bg-ink" />
        </span>
      </button>
    </div>
  );
}
