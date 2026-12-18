"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import {
  createStockRows,
  saveStock,
  setDesignSizes,
  setDesignStatus,
  updateDesign,
  type ActionState,
} from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel, rupees, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { ALL_SIZES, SIZES, sortSizes } from "@/lib/types";

export type EditorDesign = {
  id: string;
  slug: string;
  name: string;
  description: string;
  garment_type: string | null;
  print_method: string | null;
  version_a_label: string;
  version_b_label: string;
  has_versions: boolean;
  price: number | null;
  compare_at_price?: number | null;
  status: "draft" | "live" | "archived";
  sort_order: number;
  sizes?: string[] | null;
  design_colours: { id: string; name: string; hex: string; sort_order: number }[];
  variants: {
    id: string;
    sku: string;
    colour_id: string;
    version: "a" | "b";
    size: string;
    stock: number;
    reserved: number;
  }[];
  design_images: {
    id: string;
    slot: string;
    version: "a" | "b" | null;
    colour_id: string | null;
    url: string;
    alt: string;
    sort_order: number;
  }[];
};

/** Every colour x version combination a design sells, in display order. */
export function stockCombos(design: EditorDesign) {
  const colours = [...design.design_colours].sort((a, b) => a.sort_order - b.sort_order);
  const versions = design.has_versions ? (["a", "b"] as const) : (["a"] as const);
  const labels = { a: design.version_a_label, b: design.version_b_label };
  return colours.flatMap((c) =>
    versions.map((v) => ({
      colourId: c.id,
      version: v,
      label: [colours.length > 1 ? c.name : null, design.has_versions ? labels[v] : null].filter(Boolean).join(" · ") || "Stock",
    })),
  );
}

/** Re-reads the page data after a successful save, so checklists and badges update. */
function useRefreshOnOk(state: ActionState) {
  const router = useRouter();
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);
}

export function DesignDetails({ design }: { design: EditorDesign }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateDesign.bind(null, design.id), {});
  useRefreshOnOk(state);
  const fe = state.fieldErrors ?? {};
  return (
    <Panel title="Details">
      <form action={action} className="space-y-4">
        <Field label="Name" error={fe.name}>
          <input name="name" defaultValue={design.name} className={inputClass} aria-invalid={!!fe.name || undefined} />
        </Field>
        <Field label="Description" hint="Shown on the product page">
          <textarea name="description" defaultValue={design.description} rows={3} className={`${inputClass} h-auto py-2`} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Garment type" error={fe.garment_type}>
            <select name="garment_type" defaultValue={design.garment_type ?? ""} className={inputClass}>
              <option value="">Not set</option>
              <option value="pullover">Pullover</option>
              <option value="zipper">Zipper</option>
            </select>
          </Field>
          <Field label="Print method" error={fe.print_method}>
            <select name="print_method" defaultValue={design.print_method ?? ""} className={inputClass}>
              <option value="">Not set</option>
              <option value="dtf">DTF print</option>
              <option value="embroidery">Embroidery</option>
              <option value="mixed">DTF + embroidery</option>
            </select>
          </Field>
          <Field label="Version A label" error={fe.version_a_label}>
            <input name="version_a_label" defaultValue={design.version_a_label} className={inputClass} />
          </Field>
          <Field label="Version B label">
            <input name="version_b_label" defaultValue={design.version_b_label} className={inputClass} />
          </Field>
          <Field label="Price per hoodie (₹)" hint="GST included" error={fe.price}>
            <input
              name="price"
              inputMode="decimal"
              placeholder="e.g. 1999"
              defaultValue={design.price === null ? "" : String(design.price / 100)}
              className={`${inputClass} font-mono`}
              aria-invalid={!!fe.price || undefined}
            />
          </Field>
          <Field label="Original price (₹)" hint="Optional · shown crossed out" error={fe.compare_at_price}>
            <input
              name="compare_at_price"
              inputMode="decimal"
              placeholder="e.g. 2999"
              defaultValue={design.compare_at_price ? String(design.compare_at_price / 100) : ""}
              className={`${inputClass} font-mono`}
              aria-invalid={!!fe.compare_at_price || undefined}
            />
          </Field>
          <Field label="Order on shop" hint="Lower comes first" error={fe.sort_order}>
            <input name="sort_order" inputMode="numeric" defaultValue={design.sort_order} className={`${inputClass} font-mono`} />
          </Field>
        </div>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice>{state.ok}</Notice>}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </Button>
      </form>
    </Panel>
  );
}

function designSizes(design: EditorDesign) {
  return design.sizes?.length ? sortSizes(design.sizes) : [...SIZES];
}

/** Which sizes this design is sold in. */
export function SizePicker({ design }: { design: EditorDesign }) {
  const saved = designSizes(design);
  const [picked, setPicked] = useState<string[]>(saved);
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  useRefreshOnOk(state);
  const changed = picked.join() !== saved.join();

  return (
    <Panel title="Sizes">
      <p className="text-sm">Tick the sizes this design is sold in. Customers only see these.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Sizes sold">
        {ALL_SIZES.map((s) => {
          const on = picked.includes(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked((p) => (on ? p.filter((x) => x !== s) : sortSizes([...p, s])))}
              className={`h-11 min-w-14 rounded-lg border-[2.5px] border-ink px-3 font-mono text-sm font-bold ${on ? "bg-ink text-paper" : "bg-white text-ink/50 line-through"}`}
            >
              {s}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        Turning a size off hides it from the shop and keeps its stock count. New sizes start at zero stock.
      </p>
      {state.error && <div className="mt-3"><Notice tone="error">{state.error}</Notice></div>}
      {state.ok && !changed && <div className="mt-3"><Notice>{state.ok}</Notice></div>}
      <Button
        type="button"
        className="mt-4"
        disabled={pending || !changed || picked.length === 0}
        onClick={() => start(async () => setState(await setDesignSizes(design.id, picked)))}
      >
        {pending ? "Saving…" : picked.length === 0 ? "Pick at least one size" : "Save sizes"}
      </Button>
    </Panel>
  );
}

export function StockGrid({ design }: { design: EditorDesign }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveStock.bind(null, design.id), {});
  useRefreshOnOk(state);
  const [createState, setCreateState] = useState<ActionState>({});
  useRefreshOnOk(createState);
  const [creating, startCreate] = useTransition();

  const combos = stockCombos(design);
  const SIZES = designSizes(design);
  const byKey = new Map(design.variants.map((v) => [`${v.colour_id}:${v.version}:${v.size}`, v]));
  const missingRows = combos.some((c) => SIZES.some((s) => !byKey.has(`${c.colourId}:${c.version}:${s}`)));

  if (design.variants.length === 0) {
    return (
      <Panel title="Stock">
        <p className="text-sm">
          No stock rows yet. This creates one row for every {combos.length > 1 ? "colour, version and " : ""}size (
          {combos.length * SIZES.length} in all), starting at zero.
        </p>
        {createState.error && <div className="mt-3"><Notice tone="error">{createState.error}</Notice></div>}
        <Button
          type="button"
          className="mt-4"
          disabled={creating}
          onClick={() => startCreate(async () => setCreateState(await createStockRows(design.id)))}
        >
          {creating ? "Creating…" : "Create stock rows"}
        </Button>
      </Panel>
    );
  }


  return (
    <Panel title="Stock">
      <form action={action} className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left">
            <thead className="font-mono text-[11px] uppercase">
              <tr>
                <th className="py-2 pr-3">{combos.length > 1 ? "Row" : ""}</th>
                {SIZES.map((s) => (
                  <th key={s} className="px-1 py-2 text-center">{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {combos.map((combo) => (
                <tr key={`${combo.colourId}:${combo.version}`}>
                  <th scope="row" className="py-2 pr-3 text-sm font-bold whitespace-nowrap">{combo.label}</th>
                  {SIZES.map((size) => {
                    const v = byKey.get(`${combo.colourId}:${combo.version}:${size}`);
                    return (
                      <td key={size} className="px-1 py-1.5">
                        {v ? (
                          <>
                            <input type="hidden" name={`was:${v.id}`} value={v.stock} />
                            <input
                              key={v.stock}
                              name={`stock:${v.id}`}
                              defaultValue={v.stock}
                              inputMode="numeric"
                              aria-label={`${combo.label} size ${size} stock`}
                              className="h-11 w-full min-w-14 rounded-lg border-[2.5px] border-ink text-center font-mono font-bold outline-none focus:shadow-hard-red"
                            />
                            {v.reserved > 0 && (
                              <span className="mt-0.5 block text-center font-mono text-[10px] text-muted">{v.reserved} held</span>
                            )}
                          </>
                        ) : (
                          <span className="block text-center text-muted">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">Units on hand. &quot;Held&quot; units belong to orders waiting for payment.</p>
        {missingRows && (
          <p className="text-xs">
            Some rows are missing.{" "}
            <button
              type="button"
              disabled={creating}
              onClick={() => startCreate(async () => setCreateState(await createStockRows(design.id)))}
              className="font-bold underline underline-offset-2"
            >
              Create them
            </button>
          </p>
        )}
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice>{state.ok}</Notice>}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save stock"}
        </Button>
      </form>
    </Panel>
  );
}

export function PublishPanel({ design }: { design: EditorDesign }) {
  const [state, setState] = useState<ActionState>({});
  useRefreshOnOk(state);
  const [busy, start] = useTransition();
  const run = (status: "draft" | "live" | "archived") => start(async () => setState(await setDesignStatus(design.id, status)));

  const combos = stockCombos(design);
  const each = combos.length > 1 ? (design.has_versions && design.design_colours.length > 1 ? " for each colour and version" : design.has_versions ? " for each version" : " for each colour") : "";
  const checks = [
    { ok: design.price !== null, label: `Price set (${rupees(design.price)})` },
    { ok: !!design.garment_type, label: "Garment type set" },
    {
      ok: combos.every((c) => design.variants.some((v) => v.colour_id === c.colourId && v.version === c.version)),
      label: `Stock rows${each}`,
    },
    {
      ok: combos.every((c) =>
        design.design_images.some(
          (i) => i.slot === "front" && i.version === c.version && (i.colour_id === c.colourId || i.colour_id === null),
        ),
      ),
      label: `Front photo${each}`,
    },
  ];

  return (
    <Panel title="On the shop">
      <div className="flex items-center gap-2">
        <span className="text-sm">Status:</span>
        <StatusPill status={design.status} />
      </div>
      <ul className="mt-4 space-y-1.5 text-sm">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center gap-2">
            <span className={`flex size-5 items-center justify-center rounded border-[2px] border-ink text-xs font-bold ${c.ok ? "bg-ink text-paper" : "bg-white"}`}>
              {c.ok ? "✓" : ""}
            </span>
            {c.label}
          </li>
        ))}
      </ul>
      {state.error && <div className="mt-4"><Notice tone="error">{state.error}</Notice></div>}
      {state.ok && <div className="mt-4"><Notice>{state.ok}</Notice></div>}
      <div className="mt-5 flex flex-wrap gap-3">
        {design.status !== "live" && (
          <Button type="button" disabled={busy} onClick={() => run("live")}>
            Put live →
          </Button>
        )}
        {design.status === "live" && (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => run("draft")}>
            Take offline
          </Button>
        )}
        {design.status !== "archived" && (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => run("archived")}>
            Archive
          </Button>
        )}
        {design.status === "archived" && (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => run("draft")}>
            Restore to draft
          </Button>
        )}
      </div>
    </Panel>
  );
}
