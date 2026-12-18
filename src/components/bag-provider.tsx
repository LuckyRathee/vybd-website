"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { loadAccountBag, saveAccountBag } from "@/app/(store)/bag-actions";
import { bagTotals, clampQty, lineKey, MAX_BAG_LINES, parseBag, priceLines, STORAGE_KEY, type BagLine, type PricedLine } from "@/lib/bag";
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

/* Signed-in shoppers: the bag is also saved to their account (see syncAccountBag). */
const OWNER_KEY = "vybd.bag.owner";
/** Set when the account's bag couldn't be read: this device's bag must be merged in, not replaced, next time. */
const UNSYNCED_KEY = "vybd.bag.unsynced";
let accountId: string | null = null;
let retries = 0;
let saveTimer: number | undefined;
let syncing: Promise<void> | null = null;
let knownDesigns: Design[] = [];
let refreshing: Promise<void> | null = null;

function storeLocal(lines: BagLine[]) {
  const raw = JSON.stringify(lines);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    /* storage unavailable: the bag still works for this page view */
  }
  cachedRaw = raw;
  listeners.forEach((l) => l());
}

function writeRaw(lines: BagLine[]) {
  storeLocal(lines);
  if (accountId) {
    const id = accountId;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => void saveAccountBag(id, lines).catch(() => {}), 400);
  }
}

function getOwner() {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function setOwner(id: string | null) {
  try {
    if (id) window.localStorage.setItem(OWNER_KEY, id);
    else window.localStorage.removeItem(OWNER_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Called right after signing in: loads the account's bag into this device
 * (adding anything picked as a guest) before moving on, since the next page
 * may load without a full reload.
 */
export function refreshAccountBag(): Promise<void> {
  refreshing ??= syncAccountBag(knownDesigns).catch(() => {});
  syncing = refreshing;
  return refreshing;
}

/** Called on sign-out: the bag stays on the account, not on this device. */
export function forgetAccountBag() {
  window.clearTimeout(saveTimer);
  accountId = null;
  setOwner(null);
  setUnsynced(null);
  storeLocal([]);
}

function getUnsynced() {
  try {
    return window.localStorage.getItem(UNSYNCED_KEY);
  } catch {
    return null;
  }
}

function setUnsynced(id: string | null) {
  try {
    if (id) window.localStorage.setItem(UNSYNCED_KEY, id);
    else window.localStorage.removeItem(UNSYNCED_KEY);
  } catch {
    /* ignore */
  }
}

/** Same item in both bags: keep the larger quantity instead of adding them up. */
function mergeBags(a: BagLine[], b: BagLine[]): BagLine[] {
  const out = new Map(a.map((l) => [lineKey(l), l]));
  for (const l of b) {
    const prev = out.get(lineKey(l));
    out.set(lineKey(l), prev ? { ...prev, qty: clampQty(Math.max(prev.qty, l.qty)) } : l);
  }
  return [...out.values()];
}

/**
 * On page load: a signed-in shopper's device bag follows their account.
 * - Same shopper as last time: the account bag wins (it may have changed on another device).
 * - Guest bag on this device: it is added to the account bag, so nothing picked as a guest is lost.
 * - Signed out since: the device bag is cleared, so the next person doesn't see it.
 */
async function syncAccountBag(designs: Design[]) {
  const account = await loadAccountBag();
  const owner = getOwner();
  if (!account) {
    if (owner) forgetAccountBag();
    return;
  }
  if (account.failed) {
    // Couldn't read the saved bag. Keep this shopper's device bag (never another shopper's),
    // save nothing over the account's, and merge the two once a read works.
    if (owner && owner !== account.userId) forgetAccountBag();
    setUnsynced(account.userId);
    if (retries++ < 3) window.setTimeout(() => void syncAccountBag(knownDesigns).catch(() => {}), 15_000);
    return;
  }
  retries = 0;
  const saved = parseBag(JSON.stringify(account.lines), designs);
  accountId = account.userId;
  if (owner === account.userId && getUnsynced() === account.userId) {
    // Items added while the account bag was unavailable are kept alongside the saved ones.
    const merged = mergeBags(saved, parseBag(readRaw(), designs));
    storeLocal(merged);
    setUnsynced(null);
    await saveAccountBag(account.userId, merged);
  } else if (owner === account.userId) {
    storeLocal(saved);
  } else {
    const local = owner ? [] : parseBag(readRaw(), designs);
    const merged = mergeBags(saved, local);
    setOwner(account.userId);
    setUnsynced(null);
    storeLocal(merged);
    if (local.length > 0) await saveAccountBag(account.userId, merged);
  }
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
  /** False when the bag already holds MAX_BAG_LINES different items and this would be a new one. */
  add: (item: BagItem) => boolean;
  /** Adds several hoodies in one step (e.g. both versions of a design). All or nothing. */
  addMany: (items: BagItem[]) => boolean;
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

  useEffect(() => {
    knownDesigns = designs;
    // Once per page load, even when React runs effects twice in development.
    syncing ??= syncAccountBag(designs).catch(() => {
      /* offline or not configured: the device bag still works */
    });
    // Once per page load; sign-in and sign-out sync it themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addMany = useCallback<BagContextValue["addMany"]>(
    (items) => {
      let next = stored;
      for (const item of items) {
        const key = lineKey(item);
        if (next.some((l) => lineKey(l) === key)) {
          next = next.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(l.qty + 1) } : l));
        } else {
          if (next.length >= MAX_BAG_LINES) return false;
          next = [...next, { ...item, qty: 1 }];
        }
      }
      writeRaw(next);
      return true;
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
