"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { db } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/session";
import { SIZES } from "@/lib/types";

/*
 * Every action re-checks the signed-in person's role. The database client
 * here uses the secret key, so nothing else stands between a request and
 * the data.
 */

export type ActionState = { ok?: string; error?: string; fieldErrors?: Record<string, string> };

/* ------------------------------------------------------------------ */
/* Sign in / out                                                       */
/* ------------------------------------------------------------------ */

export async function signIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email or password is wrong." };

  const { data: staff } = await db().from("admin_users").select("active").eq("id", data.user.id).maybeSingle();
  if (!staff?.active) {
    await supabase.auth.signOut();
    return { error: "This account does not have admin access." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Designs                                                             */
/* ------------------------------------------------------------------ */

/** "1,999" or "1999.00" rupees -> 199900 paise. Empty -> null. */
function parseRupees(raw: string): number | null | "invalid" {
  const clean = raw.replace(/[,\s₹]/g, "");
  if (clean === "") return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(clean)) return "invalid";
  const paise = Math.round(Number(clean) * 100);
  return paise > 0 ? paise : "invalid";
}

export async function updateDesign(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();

  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const garmentType = String(form.get("garment_type") ?? "");
  const printMethod = String(form.get("print_method") ?? "");
  const labelA = String(form.get("version_a_label") ?? "").trim();
  const labelB = String(form.get("version_b_label") ?? "").trim();
  const price = parseRupees(String(form.get("price") ?? ""));
  const sortOrder = Number(form.get("sort_order") ?? 0);

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter a name.";
  if (!["", "zipper", "pullover"].includes(garmentType)) fieldErrors.garment_type = "Choose a type.";
  if (!["", "dtf", "embroidery", "mixed"].includes(printMethod)) fieldErrors.print_method = "Choose a print method.";
  if (!labelA || !labelB) fieldErrors.version_a_label = "Both versions need a label.";
  if (price === "invalid") fieldErrors.price = "Enter a price in rupees, like 1999.";
  if (!Number.isInteger(sortOrder)) fieldErrors.sort_order = "Whole number only.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const { data: current } = await db().from("designs").select("status").eq("id", id).maybeSingle();
  if (!current) return { error: "Design not found." };
  if (current.status === "live" && (price === null || garmentType === "")) {
    return { error: "A live design must keep a price and a garment type. Take it offline first." };
  }

  const { error } = await db()
    .from("designs")
    .update({
      name,
      description,
      garment_type: garmentType || null,
      print_method: printMethod || null,
      version_a_label: labelA,
      version_b_label: labelB,
      price,
      sort_order: sortOrder,
    })
    .eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };

  updateTag(CATALOGUE_TAG);
  return { ok: "Saved." };
}

/** Creates the ten stock rows (2 versions x 5 sizes) for a design, at zero. */
export async function createStockRows(id: string): Promise<ActionState> {
  await requireAdmin();
  const { data: design } = await db()
    .from("designs")
    .select("slug, design_colours(id, sort_order)")
    .eq("id", id)
    .maybeSingle();
  if (!design) return { error: "Design not found." };
  const colours = (design.design_colours as { id: string; sort_order: number }[]).sort((a, b) => a.sort_order - b.sort_order);
  if (!colours[0]) return { error: "This design has no colour yet." };

  const rows = (["a", "b"] as const).flatMap((version) =>
    SIZES.map((size) => ({
      design_id: id,
      colour_id: colours[0].id,
      version,
      size,
      sku: `VYBD-${design.slug.toUpperCase()}-${version.toUpperCase()}-${size}`,
      stock: 0,
    })),
  );
  const { error } = await db().from("variants").upsert(rows, { onConflict: "design_id,colour_id,version,size", ignoreDuplicates: true });
  if (error) return { error: `Could not create stock rows: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Stock rows created." };
}

export async function saveStock(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const { data: variants } = await db().from("variants").select("id, sku, stock, reserved").eq("design_id", id);
  if (!variants?.length) return { error: "Create the stock rows first." };

  const changes: { id: string; stock: number; delta: number }[] = [];
  for (const v of variants) {
    const raw = String(form.get(`stock:${v.id}`) ?? "").trim();
    if (!/^\d{1,5}$/.test(raw)) return { error: `${v.sku}: enter a whole number.` };
    const next = Number(raw);
    if (next < v.reserved) return { error: `${v.sku}: ${v.reserved} are held by unpaid orders, so stock cannot go below that.` };
    if (next !== v.stock) changes.push({ id: v.id, stock: next, delta: next - v.stock });
  }
  if (changes.length === 0) return { ok: "No changes." };

  for (const c of changes) {
    // Only update if nobody changed it since the form loaded.
    const before = variants.find((v) => v.id === c.id)!;
    const { data, error } = await db()
      .from("variants")
      .update({ stock: c.stock })
      .eq("id", c.id)
      .eq("stock", before.stock)
      .select("id");
    if (error) return { error: `Could not save ${before.sku}: ${error.message}` };
    if (!data?.length) return { error: `${before.sku} changed while you were editing. Reload and try again.` };
    await db().from("stock_changes").insert({
      variant_id: c.id,
      stock_delta: c.delta,
      reason: "admin_edit",
      admin_user_id: staff.id,
    });
  }
  updateTag(CATALOGUE_TAG);
  return { ok: `Saved ${changes.length} change${changes.length === 1 ? "" : "s"}.` };
}

/** Publish, unpublish or archive. Publishing checks everything a live design needs. */
export async function setDesignStatus(id: string, status: "draft" | "live" | "archived"): Promise<ActionState> {
  await requireAdmin();
  const { data: d } = await db()
    .from("designs")
    .select("price, garment_type, variants(version)")
    .eq("id", id)
    .maybeSingle();
  if (!d) return { error: "Design not found." };

  if (status === "live") {
    const missing: string[] = [];
    if (d.price === null) missing.push("a price");
    if (!d.garment_type) missing.push("a garment type");
    const versions = new Set((d.variants as { version: string }[]).map((v) => v.version));
    if (!versions.has("a") || !versions.has("b")) missing.push("stock rows for both versions");
    if (missing.length) return { error: `Before going live this design needs ${missing.join(", ")}.` };
  }

  const { error } = await db().from("designs").update({ status }).eq("id", id);
  if (error) return { error: `Could not change status: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: status === "live" ? "Live on the shop." : status === "draft" ? "Taken offline." : "Archived." };
}

/* ------------------------------------------------------------------ */
/* Settings (owner only)                                               */
/* ------------------------------------------------------------------ */

export async function updateSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin("owner");
  const announcement = String(form.get("announcement") ?? "").trim();
  const shippingFee = parseRupees(String(form.get("shipping_fee") ?? ""));
  const threshold = parseRupees(String(form.get("free_shipping_threshold") ?? ""));
  const email = String(form.get("support_email") ?? "").trim();
  const whatsapp = String(form.get("support_whatsapp") ?? "").replace(/[\s-]/g, "");
  const hours = String(form.get("support_hours") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (announcement.length > 80) fieldErrors.announcement = "Keep it under 80 characters.";
  if (shippingFee === "invalid") fieldErrors.shipping_fee = "Enter an amount in rupees, or leave empty.";
  if (threshold === "invalid") fieldErrors.free_shipping_threshold = "Enter an amount in rupees, or leave empty.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fieldErrors.support_email = "Enter a valid email.";
  if (whatsapp && !/^(\+91)?[6-9]\d{9}$/.test(whatsapp)) fieldErrors.support_whatsapp = "Enter a 10-digit Indian number.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const { error } = await db()
    .from("site_settings")
    .update({
      announcement: announcement || "Drop 01 is live",
      shipping_fee: shippingFee,
      free_shipping_threshold: threshold,
      support_email: email || null,
      support_whatsapp: whatsapp || null,
      support_hours: hours || null,
    })
    .eq("id", true);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Settings saved." };
}
