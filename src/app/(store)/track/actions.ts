"use server";

import { headers } from "next/headers";
import { normalisePhone } from "@/lib/address";
import { toTracking, TRACKING_COLUMNS, type Tracking } from "@/lib/shipping";
import { db } from "@/lib/supabase/admin";
import { hasDatabase } from "@/lib/supabase/env";

export type TrackState = { error?: string; tracking?: Tracking; order?: string; phone?: string };

/* A few tries per visitor every 10 minutes, so order numbers can't be guessed in bulk. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 10;
const tries = new Map<string, number[]>();

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (tries.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  tries.set(key, recent);
  if (tries.size > 5000) tries.clear();
  return recent.length <= MAX_TRIES;
}

/** "VYBD-1001", "vybd 1001" and "1001" all mean VYBD-1001. */
function orderNumber(raw: string): string | null {
  const digits = raw.toUpperCase().replace(/^\s*VYBD[\s-]*/, "").trim();
  return /^\d{1,10}$/.test(digits) ? `VYBD-${digits}` : null;
}

/** Looks up an order by its number and the mobile used at checkout. */
export async function trackOrder(_prev: TrackState, form: FormData): Promise<TrackState> {
  const rawOrder = String(form.get("order") ?? "").slice(0, 40);
  const rawPhone = String(form.get("phone") ?? "").slice(0, 20);
  const keep = { order: rawOrder, phone: rawPhone };

  const number = orderNumber(rawOrder);
  const phone = normalisePhone(rawPhone);
  if (!number) return { ...keep, error: "Enter the order number from your confirmation, like VYBD-1001." };
  if (!phone) return { ...keep, error: "Enter the 10-digit mobile number used at checkout." };
  if (!hasDatabase()) return { ...keep, error: "Order tracking is not available right now." };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (!allowed(ip)) return { ...keep, error: "Too many tries. Wait a few minutes, then try again." };

  const { data, error } = await db()
    .from("orders")
    .select(TRACKING_COLUMNS)
    .eq("number", number)
    .eq("phone", phone)
    .not("status", "in", "(pending_payment,expired)")
    .maybeSingle();
  if (error) {
    console.error("trackOrder failed", error.message);
    return { ...keep, error: "Could not look that up. Try again in a moment." };
  }
  if (!data) return { ...keep, error: "No order matches that number and mobile. Check both and try again." };
  return { ...keep, tracking: toTracking(data) };
}
