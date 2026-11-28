"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import {
  createStockRows,
  saveStock,
  setDesignStatus,
  updateDesign,
  type ActionState,
} from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel, rupees, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { SIZES } from "@/lib/types";

export type EditorDesign = {
  id: string;
  slug: string;
  name: string;
  description: string;
  garment_type: string | null;
  print_method: string | null;
  version_a_label: string;
  version_b_label: string;
  price: number | null;
  status: "draft" | "live" | "archived";
  sort_order: number;
  variants: { id: string; sku: string; version: "a" | "b"; size: string; stock: number; reserved: number }[];
  design_images: { id: string; slot: string; version: "a" | "b" | null; url: string; alt: string; sort_order: number }[];
};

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

export function StockGrid({ design }: { design: EditorDesign }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveStock.bind(null, design.id), {});
  useRefreshOnOk(state);
  const [createState, setCreateState] = useState<ActionState>({});
  useRefreshOnOk(createState);
  const [creating, startCreate] = useTransition();

  if (design.variants.length === 0) {
    return (
      <Panel title="Stock">
        <p className="text-sm">
          No stock rows yet. This creates one row for each version and size (10 in all), starting at zero.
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

  const byKey = new Map(design.variants.map((v) => [`${v.version}:${v.size}`, v]));
  const labels = { a: design.version_a_label, b: design.version_b_label };

  return (
    <Panel title="Stock">
      <form action={action} className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left">
            <thead className="font-mono text-[11px] uppercase">
              <tr>
                <th className="py-2 pr-3">Version</th>
                {SIZES.map((s) => (
                  <th key={s} className="px-1 py-2 text-center">{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["a", "b"] as const).map((version) => (
                <tr key={version}>
                  <th scope="row" className="py-2 pr-3 text-sm font-bold">{labels[version]}</th>
                  {SIZES.map((size) => {
                    const v = byKey.get(`${version}:${size}`);
                    return (
                      <td key={size} className="px-1 py-1.5">
                        {v ? (
                          <>
                            <input
                              name={`stock:${v.id}`}
                              defaultValue={v.stock}
                              inputMode="numeric"
                              aria-label={`${labels[version]} size ${size} stock`}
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

  const versions = new Set(design.variants.map((v) => v.version));
  const checks = [
    { ok: design.price !== null, label: `Price set (${rupees(design.price)})` },
    { ok: !!design.garment_type, label: "Garment type set" },
    { ok: versions.has("a") && versions.has("b"), label: "Stock rows for both versions" },
    {
      ok: (["a", "b"] as const).every((v) => design.design_images.some((i) => i.slot === "front" && i.version === v)),
      label: "Front photo for each version",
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
