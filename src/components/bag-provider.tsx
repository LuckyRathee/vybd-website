"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { bagTotals, clampQty, lineKey, parseBag, priceLines, STORAGE_KEY, type BagLine, type PricedLine } from "@/lib/bag";
import type { Design, Size, VersionKey } from "@/lib/types";

/* Device storage, wrapped so private windows or blocked storage never break the page */
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeRaw(lines: BagLine[]) {
  const raw = JSON.stringify(lines);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    /* storage unavailable: the bag still works for this page view */
  }
  cachedRaw = raw;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = e.newValue;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  if (cachedRaw === undefined) cachedRaw = readRaw();
  return cachedRaw;
}

/* The server and the first client render both see an empty bag, so markup always matches */
const getServerSnapshot = () => null;

type BagItem = { slug: string; colour: string; version: VersionKey; size: Size };

type BagContextValue = {
  lines: PricedLine[];
  count: number;
  subtotal: number | null;
  /** Number of Version A + B pairs in the bag, and the saving they earn. */
  pairs: number;
  pairDiscount: number;
  /** Subtotal minus pair savings; null while any item has no price. */
  total: number | null;
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (item: BagItem) => void;
  /** Adds several hoodies in one step (e.g. both versions of a design). */
  addMany: (items: BagItem[]) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ designs, children }: { designs: Design[]; children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const stored = useMemo(() => parseBag(raw, designs), [raw, designs]);
  const lines = useMemo(() => priceLines(stored, designs), [stored, designs]);
  const { count, subtotal, pairs, pairDiscount, total } = bagTotals(lines);
  const [open, setOpen] = useState(false);

  const addMany = useCallback<BagContextValue["addMany"]>(
    (items) => {
      let next = stored;
      for (const item of items) {
        const key = lineKey(item);
        next = next.some((l) => lineKey(l) === key)
          ? next.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(l.qty + 1) } : l))
          : [...next, { ...item, qty: 1 }];
      }
      writeRaw(next);
    },
    [stored],
  );
  const add = useCallback<BagContextValue["add"]>((item) => addMany([item]), [addMany]);

  const setQty = useCallback(
    (key: string, qty: number) => writeRaw(stored.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(qty) } : l))),
    [stored],
  );
  const remove = useCallback((key: string) => writeRaw(stored.filter((l) => lineKey(l) !== key)), [stored]);
  const clear = useCallback(() => writeRaw([]), []);

  const value = useMemo(
    () => ({ lines, count, subtotal, pairs, pairDiscount, total, open, setOpen, add, addMany, setQty, remove, clear }),
    [lines, count, subtotal, pairs, pairDiscount, total, open, add, addMany, setQty, remove, clear],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used inside BagProvider");
  return ctx;
}
