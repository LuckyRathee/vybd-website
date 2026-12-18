"use server";

import { extractPalette } from "@/lib/palette-extract";
import { backgroundFor, parsePalette, readableOn, type Palette } from "@/lib/palette";
import { updateTag } from "next/cache";
import sharp from "sharp";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { db } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/session";
import { colourCode, GARMENT_COLOURS } from "@/lib/colours";
import { isSize, SIZES, sortSizes } from "@/lib/types";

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
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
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
  const compareAt = parseRupees(String(form.get("compare_at_price") ?? ""));
  const sortOrder = Number(form.get("sort_order") ?? 0);

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter a name.";
  if (!["", "zipper", "pullover"].includes(garmentType)) fieldErrors.garment_type = "Choose a type.";
  if (!["", "dtf", "embroidery", "mixed"].includes(printMethod)) fieldErrors.print_method = "Choose a print method.";
  if (!labelA || !labelB) fieldErrors.version_a_label = "Both versions need a label.";
  if (price === "invalid") fieldErrors.price = "Enter a price in rupees, like 1999.";
  if (compareAt === "invalid") fieldErrors.compare_at_price = "Enter a price in rupees, or leave empty.";
  else if (compareAt !== null && (price === null || price === "invalid" || compareAt <= price))
    fieldErrors.compare_at_price = "Must be higher than the selling price.";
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
      compare_at_price: compareAt,
      sort_order: sortOrder,
    })
    .eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };

  updateTag(CATALOGUE_TAG);
  return { ok: "Saved." };
}

/** SKU for one hoodie. Colour is only part of it when a design comes in several colours. */
function skuFor(slug: string, colour: string | null, version: string, size: string) {
  return ["VYBD", slug.toUpperCase(), colour ? colourCode(colour) : null, version.toUpperCase(), size]
    .filter(Boolean)
    .join("-");
}

/**
 * Creates any missing stock rows at zero: every colour x every size, for both
 * versions on paired designs and Version A only on single hoodies.
 */
export async function createStockRows(id: string): Promise<ActionState> {
  await requireAdmin();
  const { data: design } = await db()
    .from("designs")
    .select("slug, has_versions, sizes, design_colours(id, name, sort_order)")
    .eq("id", id)
    .maybeSingle();
  if (!design) return { error: "Design not found." };
  const sizes = design.sizes?.length ? sortSizes(design.sizes) : [...SIZES];
  const colours = (design.design_colours as { id: string; name: string; sort_order: number }[]).sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  if (!colours[0]) return { error: "This design has no colour yet." };
  const versions = design.has_versions ? (["a", "b"] as const) : (["a"] as const);
  const multiColour = colours.length > 1;

  const rows = colours.flatMap((c) =>
    versions.flatMap((version) =>
      sizes.map((size) => ({
        design_id: id,
        colour_id: c.id,
        version,
        size,
        sku: skuFor(design.slug, multiColour ? c.name : null, version, size),
        stock: 0,
      })),
    ),
  );
  const { error } = await db()
    .from("variants")
    .upsert(rows, { onConflict: "design_id,colour_id,version,size", ignoreDuplicates: true });
  if (error) return { error: `Could not create stock rows: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Stock rows created." };
}

/**
 * Sets which sizes a design is sold in. New sizes get stock rows at zero; sizes
 * turned off disappear from the shop but keep their rows for past orders.
 */
export async function setDesignSizes(id: string, picked: string[]): Promise<ActionState> {
  await requireAdmin();
  const sizes = sortSizes(picked.filter(isSize));
  if (sizes.length === 0) return { error: "Pick at least one size." };
  const { data, error } = await db().from("designs").update({ sizes }).eq("id", id).select("id");
  if (error) {
    if (/sizes/.test(error.message)) return { error: "Run the sizes migration in Supabase first (20261211000000_design_sizes.sql)." };
    return { error: `Could not save sizes: ${error.message}` };
  }
  if (!data?.length) return { error: "Design not found." };
  const { count } = await db().from("variants").select("id", { count: "exact", head: true }).eq("design_id", id);
  if (count) {
    const rows = await createStockRows(id);
    if (rows.error) return rows;
  }
  updateTag(CATALOGUE_TAG);
  return { ok: `Sizes saved: ${sizes.join(", ")}.` };
}

export async function saveStock(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireAdmin();
  const { data: variants } = await db().from("variants").select("id, sku, stock, reserved").eq("design_id", id);
  if (!variants?.length) return { error: "Create the stock rows first." };

  // Compare with the stock the form showed (not today's), so only sizes the admin actually edited change.
  const changes: { id: string; from: number; stock: number }[] = [];
  for (const v of variants) {
    const raw = String(form.get(`stock:${v.id}`) ?? "").trim();
    if (!/^\d{1,5}$/.test(raw)) return { error: `${v.sku}: enter a whole number.` };
    const next = Number(raw);
    const wasRaw = String(form.get(`was:${v.id}`) ?? "");
    const was = /^\d{1,5}$/.test(wasRaw) ? Number(wasRaw) : v.stock;
    if (next === was) continue;
    if (next < v.reserved)
      return { error: `${v.sku}: ${v.reserved} are held by unpaid orders, so stock cannot go below that.` };
    changes.push({ id: v.id, from: was, stock: next });
  }
  if (changes.length === 0) return { ok: "No changes." };

  // One step in the database: each size changes only if it still has the stock this form showed,
  // so a sale made while the form was open is never undone.
  const { error } = await db().rpc("apply_stock_edits", {
    p_design_id: id,
    p_admin: staff.id,
    p_changes: changes.map((c) => ({ id: c.id, from: c.from, to: c.stock })),
  });
  if (error) {
    const sku = error.details || "A size";
    if (error.message.includes("stock_conflict"))
      return { error: `${sku} changed while you were editing (probably a sale). Reload and try again; nothing was saved.` };
    if (error.message.includes("stock_below_held"))
      return { error: `${sku}: units are now held by unpaid orders, so stock cannot go that low. Nothing was saved.` };
    return { error: `Could not save stock: ${error.message}` };
  }
  updateTag(CATALOGUE_TAG);
  return { ok: `Saved ${changes.length} change${changes.length === 1 ? "" : "s"}.` };
}

/** Publish, unpublish or archive. Publishing checks everything a live design needs. */
export async function setDesignStatus(id: string, status: "draft" | "live" | "archived"): Promise<ActionState> {
  await requireAdmin();
  const { data: d } = await db()
    .from("designs")
    .select(
      "price, garment_type, has_versions, design_colours(id, name), variants(version, colour_id), design_images(slot, version, colour_id)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!d) return { error: "Design not found." };

  if (status === "live") {
    const missing: string[] = [];
    if (d.price === null) missing.push("a price");
    if (!d.garment_type) missing.push("a garment type");
    const colours = d.design_colours as { id: string; name: string }[];
    const needVersions = d.has_versions ? ["a", "b"] : ["a"];
    const rows = new Set(
      (d.variants as { version: string; colour_id: string }[]).map((v) => `${v.colour_id}:${v.version}`),
    );
    const fronts = (d.design_images as { slot: string; version: string | null; colour_id: string | null }[]).filter(
      (i) => i.slot === "front",
    );
    const noRows: string[] = [];
    const noFront: string[] = [];
    for (const c of colours) {
      for (const v of needVersions) {
        const label = [colours.length > 1 ? c.name : null, d.has_versions ? `Version ${v.toUpperCase()}` : null]
          .filter(Boolean)
          .join(" ");
        if (!rows.has(`${c.id}:${v}`)) noRows.push(label || "this design");
        if (!fronts.some((f) => f.version === v && (f.colour_id === c.id || f.colour_id === null)))
          noFront.push(label || "this design");
      }
    }
    if (noRows.length) missing.push(`stock rows (${noRows.join(", ")})`);
    if (noFront.length) missing.push(`a front photo (${noFront.join(", ")})`);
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
  const pickup = String(form.get("shiprocket_pickup") ?? "").trim();
  const whole = (name: string, min: number, max: number) => {
    const n = Number(String(form.get(name) ?? "").trim());
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };
  const weight = whole("parcel_weight_g", 50, 20000);
  const box = { box_length_cm: whole("box_length_cm", 1, 200), box_breadth_cm: whole("box_breadth_cm", 1, 200), box_height_cm: whole("box_height_cm", 1, 200) };

  const fieldErrors: Record<string, string> = {};
  if (pickup.length > 60) fieldErrors.shiprocket_pickup = "Keep it under 60 characters.";
  if (weight === null) fieldErrors.parcel_weight_g = "Grams, 50 to 20000.";
  for (const [k, v] of Object.entries(box)) if (v === null) fieldErrors[k] = "Whole cm, 1 to 200.";
  if (announcement.length > 80) fieldErrors.announcement = "Keep it under 80 characters.";
  if (shippingFee === "invalid") fieldErrors.shipping_fee = "Enter an amount in rupees, or leave empty.";
  if (threshold === "invalid") fieldErrors.free_shipping_threshold = "Enter an amount in rupees, or leave empty.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fieldErrors.support_email = "Enter a valid email.";
  if (whatsapp && !/^(\+91)?[6-9]\d{9}$/.test(whatsapp))
    fieldErrors.support_whatsapp = "Enter a 10-digit Indian number.";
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
      shiprocket_pickup: pickup || null,
      parcel_weight_g: weight,
      ...box,
    })
    .eq("id", true);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Settings saved." };
}

/* ------------------------------------------------------------------ */
/* Product photos                                                      */
/* ------------------------------------------------------------------ */

const BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const SLOTS = ["front", "back", "on_model", "detail", "connector", "side_by_side", "cutout"] as const;

/** Identify the image type from the file's first bytes, not its name or claimed type. */
function sniffImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  const b = bytes;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    return { mime: "image/png", ext: "png" };
  if (
    b.length >= 12 &&
    String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" &&
    String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

async function trimCutout(bytes: Uint8Array): Promise<Uint8Array> {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] < 40) data[i] = 0;
  const cleaned = await sharp(data, { raw: info }).png().toBuffer();
  const out = await sharp(cleaned)
    .trim({ threshold: 1 })
    .resize({ height: 1600, withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer();
  return new Uint8Array(out);
}

function storagePathFromUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export async function uploadImage(designId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();

  const file = form.get("file");
  const slot = String(form.get("slot") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const colourRaw = String(form.get("colour") ?? "");
  const alt = String(form.get("alt") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (!(file instanceof File) || file.size === 0) fieldErrors.file = "Choose a photo.";
  else if (file.size > MAX_IMAGE_BYTES)
    fieldErrors.file = "Photo is over 5 MB. Export a smaller version and try again.";
  if (!(SLOTS as readonly string[]).includes(slot)) fieldErrors.slot = "Choose where this photo goes.";
  const version = versionRaw === "a" || versionRaw === "b" ? versionRaw : null;
  if ((slot === "front" || slot === "cutout") && !version) fieldErrors.version = "This photo needs a version.";
  if (alt.length < 3 || alt.length > 200) fieldErrors.alt = "Describe the photo in a few words (3–200 characters).";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const bytes = new Uint8Array(await (file as File).arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { fieldErrors: { file: "Only JPG, PNG or WebP photos." } };
  if (slot === "cutout" && kind.mime === "image/jpeg") {
    return { fieldErrors: { file: "Rack cut-outs need a transparent background: upload a PNG or WebP." } };
  }

  const { data: design } = await db()
    .from("designs")
    .select("id, design_colours(id, name)")
    .eq("id", designId)
    .maybeSingle();
  if (!design) return { error: "Design not found." };
  // Empty means the photo applies to every colour.
  const colourRow = colourRaw
    ? (design.design_colours as { id: string; name: string }[]).find((c) => c.id === colourRaw)
    : null;
  if (colourRaw && !colourRow) return { fieldErrors: { colour: "Choose a colour of this design." } };

  // Rack cut-outs: drop faint leftover background specks and trim empty transparent
  // margins, so every hoodie hangs from the rail at the same scale.
  let body: Uint8Array = bytes;
  let ext = kind.ext;
  let mime = kind.mime;
  if (slot === "cutout") {
    try {
      body = await trimCutout(bytes);
      ext = "webp";
      mime = "image/webp";
    } catch {
      return { fieldErrors: { file: "Could not process this cut-out. Try exporting it again as PNG." } };
    }
  }

  // Front and cut-out photos set the product page colours: read them from the artwork.
  let palette: Palette | null = null;
  if (slot === "front" || slot === "cutout") {
    try {
      palette = await extractPalette(Buffer.from(body));
    } catch {
      palette = null; // the page falls back to the drawn artwork colours
    }
  }

  const path = `${designId}/${slot}-${version ?? "all"}-${crypto.randomUUID()}.${ext}`;
  const upload = await db()
    .storage.from(BUCKET)
    .upload(path, body, { contentType: mime, upsert: false, cacheControl: "31536000" });
  if (upload.error) return { error: `Upload failed: ${upload.error.message}` };
  const { data: pub } = db().storage.from(BUCKET).getPublicUrl(path);

  // New photos go to the end of their slot.
  const { data: last } = await db()
    .from("design_images")
    .select("sort_order")
    .eq("design_id", designId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  let { error } = await db()
    .from("design_images")
    .insert({
      design_id: designId,
      slot,
      version: slot === "side_by_side" ? null : version,
      colour_id: colourRow?.id ?? null,
      url: pub.publicUrl,
      alt,
      sort_order: (last?.sort_order ?? 0) + 1,
      palette,
    });
  if (error && /palette/.test(error.message)) {
    // The palette migration has not run yet: save the photo without its colours.
    ({ error } = await db()
      .from("design_images")
      .insert({
        design_id: designId,
        slot,
        version: slot === "side_by_side" ? null : version,
        colour_id: colourRow?.id ?? null,
        url: pub.publicUrl,
        alt,
        sort_order: (last?.sort_order ?? 0) + 1,
      }));
  }
  if (error) {
    await db().storage.from(BUCKET).remove([path]);
    return { error: `Could not save the photo: ${error.message}` };
  }
  updateTag(CATALOGUE_TAG);
  return { ok: "Photo added." };
}

export async function deleteImage(imageId: string): Promise<ActionState> {
  await requireAdmin();
  const { data: img } = await db().from("design_images").select("id, url").eq("id", imageId).maybeSingle();
  if (!img) return { error: "Photo not found." };
  const { error } = await db().from("design_images").delete().eq("id", imageId);
  if (error) return { error: `Could not delete: ${error.message}` };
  const path = storagePathFromUrl(img.url);
  if (path) await db().storage.from(BUCKET).remove([path]);
  updateTag(CATALOGUE_TAG);
  return { ok: "Photo removed." };
}

export async function updateImageAlt(imageId: string, alt: string): Promise<ActionState> {
  await requireAdmin();
  const clean = alt.trim();
  if (clean.length < 3 || clean.length > 200) return { error: "Description must be 3–200 characters." };
  const { error } = await db().from("design_images").update({ alt: clean }).eq("id", imageId);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Saved." };
}

/** Staff picked the page colours for a photo by hand: keep them over the automatic ones. */
export async function setImagePalette(imageId: string, glow1: string, glow2: string): Promise<ActionState> {
  await requireAdmin();
  const hex = /^#[0-9a-f]{6}$/i;
  if (!hex.test(glow1) || !hex.test(glow2)) return { error: "Pick two colours." };
  const { data: img } = await db().from("design_images").select("id, palette").eq("id", imageId).maybeSingle();
  if (!img) return { error: "Photo not found." };
  const current = parsePalette(img.palette);
  const palette: Palette = {
    base: current?.base ?? "#0e0e0e",
    glow: [glow1.toLowerCase(), glow2.toLowerCase()],
    accent: readableOn(glow1, backgroundFor(glow1)),
    manual: true,
  };
  const { error } = await db().from("design_images").update({ palette }).eq("id", imageId);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag(CATALOGUE_TAG);
  return { ok: "Colours saved." };
}

/** Throw away hand-picked colours and read them from the photo again. */
export async function resetImagePalette(imageId: string): Promise<ActionState> {
  await requireAdmin();
  const { data: img } = await db().from("design_images").select("id, url").eq("id", imageId).maybeSingle();
  if (!img) return { error: "Photo not found." };
  try {
    const res = await fetch(img.url);
    if (!res.ok) return { error: "Could not read the photo." };
    const palette = await extractPalette(Buffer.from(await res.arrayBuffer()));
    const { error } = await db().from("design_images").update({ palette }).eq("id", imageId);
    if (error) return { error: `Could not save: ${error.message}` };
  } catch {
    return { error: "Could not read colours from this photo." };
  }
  updateTag(CATALOGUE_TAG);
  return { ok: "Colours read from the photo." };
}

/** Swap a photo with its neighbour in the design's photo order. */
export async function moveImage(imageId: string, direction: "up" | "down"): Promise<ActionState> {
  await requireAdmin();
  const { data: img } = await db()
    .from("design_images")
    .select("id, design_id, sort_order")
    .eq("id", imageId)
    .maybeSingle();
  if (!img) return { error: "Photo not found." };
  const { data: all } = await db()
    .from("design_images")
    .select("id, sort_order")
    .eq("design_id", img.design_id)
    .order("sort_order");
  const list = all ?? [];
  const i = list.findIndex((x) => x.id === imageId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return {};
  // Renumber so the swap is clean even if two photos shared a number.
  const order = list.map((x) => x.id);
  [order[i], order[j]] = [order[j], order[i]];
  for (let k = 0; k < order.length; k++) {
    await db()
      .from("design_images")
      .update({ sort_order: k + 1 })
      .eq("id", order[k]);
  }
  updateTag(CATALOGUE_TAG);
  return { ok: "Moved." };
}

/* ------------------------------------------------------------------ */
/* New design                                                          */
/* ------------------------------------------------------------------ */

export async function createDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const garmentType = String(form.get("garment_type") ?? "");
  const colours = form
    .getAll("colours")
    .map(String)
    .filter((c, i, all) => all.indexOf(c) === i);
  const hasVersions = form.get("has_versions") === "on";
  const description = String(form.get("description") ?? "").trim();
  const labelA = String(form.get("version_a_label") ?? "").trim() || "Version A";
  const labelB = String(form.get("version_b_label") ?? "").trim() || "Version B";
  const price = parseRupees(String(form.get("price") ?? ""));

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter a name.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fieldErrors.slug = "Use letters, numbers and dashes, e.g. night-moth.";
  if (!["", "zipper", "pullover"].includes(garmentType)) fieldErrors.garment_type = "Choose a type.";
  if (colours.length === 0 || colours.some((c) => !(c in GARMENT_COLOURS)))
    fieldErrors.colours = "Choose at least one colour.";
  if (price === "invalid") fieldErrors.price = "Enter a price in rupees, like 1999, or leave empty.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const { data: taken } = await db().from("designs").select("id").eq("slug", slug).maybeSingle();
  if (taken) return { fieldErrors: { slug: "Another design already uses this web address." } };

  const { data: maxRow } = await db()
    .from("designs")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: created, error } = await db()
    .from("designs")
    .insert({
      slug,
      name,
      description,
      garment_type: garmentType || null,
      version_a_label: labelA,
      version_b_label: labelB,
      has_versions: hasVersions,
      price,
      status: "draft",
      sort_order: (maxRow?.sort_order ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error || !created) return { error: `Could not create the design: ${error?.message ?? "unknown error"}` };

  const { error: colourError } = await db()
    .from("design_colours")
    .insert(
      colours.map((name, i) => ({
        design_id: created.id,
        name,
        hex: GARMENT_COLOURS[name as keyof typeof GARMENT_COLOURS],
        sort_order: i,
      })),
    );
  if (colourError) {
    await db().from("designs").delete().eq("id", created.id);
    return { error: `Could not save the colour: ${colourError.message}` };
  }
  redirect(`/admin/designs/${created.id}?new=1`);
}
