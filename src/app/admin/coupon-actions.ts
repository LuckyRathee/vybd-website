"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { normaliseCode } from "@/lib/coupons";
import { db } from "@/lib/supabase/admin";

const rupeesToPaise = (raw: FormDataEntryValue | null): number | null => {
  const s = String(raw ?? "").replace(/[₹,\s]/g, "");
  if (!s) return null;
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : NaN;
};

const day = (raw: FormDataEntryValue | null) => {
  const s = String(raw ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};

/** Creates a discount code. Owner only. */
export async function createCoupon(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin("owner");
  const fe: Record<string, string> = {};

  const code = normaliseCode(form.get("code"));
  if (!code) fe.code = "3 to 20 letters or numbers, like WINTER10.";

  const kind = form.get("kind") === "flat" ? "flat" : "percent";
  let value = 0;
  if (kind === "percent") {
    const n = Number(String(form.get("value") ?? "").trim());
    if (!Number.isInteger(n) || n < 1 || n > 90) fe.value = "A whole number from 1 to 90.";
    else value = n;
  } else {
    const p = rupeesToPaise(form.get("value"));
    if (!p || Number.isNaN(p) || p < 100) fe.value = "An amount of ₹1 or more.";
    else value = p;
  }

  const min = rupeesToPaise(form.get("min_order"));
  if (Number.isNaN(min)) fe.min_order = "An amount in rupees, or leave empty.";

  const maxRaw = String(form.get("max_uses") ?? "").trim();
  const max_uses = maxRaw ? Number(maxRaw) : null;
  if (max_uses !== null && (!Number.isInteger(max_uses) || max_uses < 1)) fe.max_uses = "A whole number, or leave empty.";

  const from = day(form.get("starts_on"));
  const to = day(form.get("ends_on"));
  // Dates are India time: from the start of the first day to the end of the last.
  const starts_at = from ? `${from}T00:00:00+05:30` : null;
  const ends_at = to ? `${to}T23:59:59+05:30` : null;
  if (starts_at && ends_at && starts_at >= ends_at) fe.ends_on = "Must be on or after the start date.";
  if (ends_at && Date.parse(ends_at) < Date.now()) fe.ends_on = "This date has already passed.";

  if (Object.keys(fe).length) return { error: "Check the highlighted fields.", fieldErrors: fe };

  const { error } = await db().from("coupons").insert({
    code,
    kind,
    value,
    min_order: min ?? 0,
    max_uses,
    starts_at,
    ends_at,
    active: true,
  });
  if (error) {
    if (error.code === "23505") return { error: "That code already exists.", fieldErrors: { code: "Already used." } };
    return { error: `Could not create the code: ${error.message}` };
  }
  revalidatePath("/admin/coupons");
  return { ok: `${code} is live.` };
}

/** Pauses or resumes a code. Owner only. */
export async function setCouponActive(id: string, active: boolean): Promise<ActionState> {
  await requireAdmin("owner");
  const { error } = await db().from("coupons").update({ active }).eq("id", id);
  if (error) return { error: `Could not update the code: ${error.message}` };
  revalidatePath("/admin/coupons");
  return { ok: active ? "Code resumed." : "Code paused." };
}

/** Deletes a code that no order has used. Used codes can only be paused. */
export async function deleteCoupon(id: string): Promise<ActionState> {
  await requireAdmin("owner");
  const { data: c } = await db().from("coupons").select("code").eq("id", id).maybeSingle();
  if (!c) return { error: "Code not found." };
  const { count } = await db().from("orders").select("id", { count: "exact", head: true }).eq("coupon_code", c.code);
  if (count) return { error: `${c.code} is on ${count} order${count === 1 ? "" : "s"}. Pause it instead.` };
  const { error } = await db().from("coupons").delete().eq("id", id);
  if (error) return { error: `Could not delete the code: ${error.message}` };
  revalidatePath("/admin/coupons");
  return { ok: `${c.code} deleted.` };
}
