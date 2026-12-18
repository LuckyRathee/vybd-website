"use client";

import { useActionState, useState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { addOrderUpdate, bookWithShiprocket, deleteOrderUpdate, updateParcel2, updateShipment } from "@/app/admin/order-actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { COURIERS, suggestedLink, when } from "@/lib/shipping";

export type Shipment = {
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  expected_delivery: string | null;
};

/**
 * Courier, tracking number, tracking link and expected date. Used when marking
 * an order shipped and when fixing details afterwards.
 */
export function ShippingFields({ initial, fe }: { initial?: Shipment; fe: Record<string, string> }) {
  const [courier, setCourier] = useState(initial?.courier ?? "");
  const [awb, setAwb] = useState(initial?.tracking_number ?? "");
  const auto = suggestedLink(courier, awb.trim());

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Courier" error={fe.courier}>
        <input
          name="courier"
          list="vybd-couriers"
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
          className={inputClass}
          placeholder="Pick or type"
          autoComplete="off"
        />
        <datalist id="vybd-couriers">
          {COURIERS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>
      <Field label="Tracking / AWB number" error={fe.tracking}>
        <input name="tracking" value={awb} onChange={(e) => setAwb(e.target.value)} className={`${inputClass} font-mono`} autoComplete="off" />
      </Field>
      <Field
        label="Tracking link"
        hint={auto ? "Optional: built automatically" : "Optional: paste from the courier"}
        error={fe.tracking_url}
      >
        <input
          name="tracking_url"
          type="url"
          defaultValue={initial?.tracking_url ?? ""}
          className={inputClass}
          placeholder={auto || "https://"}
        />
      </Field>
      <Field label="Expected delivery" hint="Optional" error={fe.expected_delivery}>
        <input name="expected_delivery" type="date" defaultValue={initial?.expected_delivery ?? ""} className={inputClass} />
      </Field>
    </div>
  );
}

type Update = { id: string; message: string; location: string; created_at: string };

/** Shipping details and customer-facing updates on the admin order page. */
export type Parcel2 = { courier: string | null; tracking_number: string | null; tracking_url: string | null };

/** Courier and tracking for the second address of a two-address order. */
function Parcel2Form({ id, parcel }: { id: string; parcel: Parcel2 }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateParcel2.bind(null, id), {});
  const [courier, setCourier] = useState(parcel.courier ?? "");
  const [awb, setAwb] = useState(parcel.tracking_number ?? "");
  const auto = suggestedLink(courier, awb.trim());
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3 rounded-xl border-[2.5px] border-dashed border-red p-3">
      <p className="font-mono text-xs font-bold uppercase">Parcel 2 · second address</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Courier" error={fe.courier}>
          <input name="courier" list="vybd-couriers-2" value={courier} onChange={(e) => setCourier(e.target.value)} className={inputClass} autoComplete="off" />
          <datalist id="vybd-couriers-2">
            {COURIERS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Tracking / AWB" error={fe.tracking}>
          <input name="tracking" value={awb} onChange={(e) => setAwb(e.target.value)} className={`${inputClass} font-mono`} autoComplete="off" />
        </Field>
        <Field label="Tracking link" hint="Optional" error={fe.tracking_url}>
          <input name="tracking_url" type="url" defaultValue={parcel.tracking_url ?? ""} className={inputClass} placeholder={auto || "https://"} />
        </Field>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : parcel.tracking_number ? "Save parcel 2" : "Add parcel 2 tracking"}
      </Button>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice>{state.ok}</Notice>}
    </form>
  );
}

/** One parcel's booking in Shiprocket. */
export type SrParcel = {
  label: string;
  stage: "created" | "awb" | "pickup" | null;
  status: string | null;
  labelUrl: string | null;
  courier: string | null;
  awb: string | null;
  /** Tracking typed in by hand: staff booked it themselves. */
  manual: boolean;
};

const STAGE: Record<string, string> = {
  created: "Order created · no courier yet",
  awb: "Courier assigned · pickup not booked",
  pickup: "Pickup requested",
};

/** Shiprocket booking state, with a button to book or finish booking a packed order. */
function ShiprocketBox({ id, status, on, parcels }: { id: string; status: string; on: boolean; parcels: SrParcel[] }) {
  const [state, book, booking] = useActionState<ActionState, FormData>(() => bookWithShiprocket(id), {});
  const unfinished = parcels.some((p) => !p.manual && p.stage !== "pickup");
  const canBook = on && status === "packed" && unfinished;
  const anything = parcels.some((p) => p.stage);
  if (!anything && !canBook) return null;

  return (
    <div className="space-y-3 rounded-xl border-[2.5px] border-ink/15 p-3">
      <p className="font-mono text-xs font-bold uppercase">Shiprocket</p>
      {parcels.map((p) =>
        p.stage ? (
          <dl key={p.label} className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
            {parcels.length > 1 && <dt className="font-mono text-xs font-bold uppercase sm:col-span-2">{p.label}</dt>}
            <dt className="font-mono text-xs text-muted uppercase">Booking</dt>
            <dd className="font-bold">{STAGE[p.stage]}</dd>
            {p.awb && (
              <>
                <dt className="font-mono text-xs text-muted uppercase">Courier</dt>
                <dd>
                  {p.courier} · <span className="font-mono">{p.awb}</span>
                </dd>
              </>
            )}
            {p.status && (
              <>
                <dt className="font-mono text-xs text-muted uppercase">Courier says</dt>
                <dd>{p.status}</dd>
              </>
            )}
            {p.labelUrl && (
              <>
                <dt className="font-mono text-xs text-muted uppercase">Label</dt>
                <dd>
                  <a className="underline" href={p.labelUrl} target="_blank" rel="noopener noreferrer">
                    Download to print
                  </a>
                </dd>
              </>
            )}
          </dl>
        ) : (
          parcels.length > 1 && (
            <p key={p.label} className="text-sm text-muted">
              {p.label}: {p.manual ? "tracking added by hand" : "not booked yet"}
            </p>
          )
        ),
      )}
      {canBook && (
        <form action={book}>
          <Button type="submit" disabled={booking}>
            {booking ? "Booking…" : anything ? "Finish Shiprocket booking" : "Book with Shiprocket"}
          </Button>
        </form>
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice>{state.ok}</Notice>}
    </div>
  );
}

export function ShipmentPanel({
  id,
  status,
  shipment,
  parcel2 = null,
  updates,
  shiprocket,
}: {
  id: string;
  status: string;
  shipment: Shipment;
  parcel2?: Parcel2 | null;
  updates: Update[];
  shiprocket: { on: boolean; parcels: SrParcel[] };
}) {
  const shipped = status === "shipped" || status === "delivered";
  const canPost = ["paid", "packed", "shipped", "delivered"].includes(status);
  const [editing, setEditing] = useState(false);
  const [saveState, save, saving] = useActionState<ActionState, FormData>(updateShipment.bind(null, id), {});
  const [postState, post, posting] = useActionState<ActionState, FormData>(addOrderUpdate.bind(null, id), {});
  const [removing, startRemove] = useTransition();

  if (!shipped && !canPost) return null;

  return (
    <Panel title="Shipping & tracking">
      <div className="space-y-5">
        {shipped && !editing && (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <dt className="font-mono text-xs text-muted uppercase">Courier</dt>
              <dd className="font-bold">{shipment.courier}</dd>
              <dt className="font-mono text-xs text-muted uppercase">Tracking</dt>
              <dd className="font-mono font-bold break-all">{shipment.tracking_number}</dd>
              {shipment.expected_delivery && (
                <>
                  <dt className="font-mono text-xs text-muted uppercase">Expected</dt>
                  <dd>{shipment.expected_delivery}</dd>
                </>
              )}
              {shipment.tracking_url && (
                <>
                  <dt className="font-mono text-xs text-muted uppercase">Link</dt>
                  <dd className="break-all">
                    <a className="underline" href={shipment.tracking_url} target="_blank" rel="noopener noreferrer">
                      {shipment.tracking_url}
                    </a>
                  </dd>
                </>
              )}
            </dl>
            <button type="button" onClick={() => setEditing(true)} className="font-mono text-xs font-bold uppercase underline underline-offset-2">
              Edit
            </button>
          </div>
        )}
        {shipped && editing && (
          <form action={save} className="space-y-3">
            <ShippingFields initial={shipment} fe={saveState.fieldErrors ?? {}} />
            <div className="flex gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save details"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                Done
              </Button>
            </div>
            {saveState.error && <Notice tone="error">{saveState.error}</Notice>}
            {saveState.ok && <Notice>{saveState.ok}</Notice>}
          </form>
        )}
        <ShiprocketBox id={id} status={status} on={shiprocket.on} parcels={shiprocket.parcels} />
        {!shipped && (
          <p className="text-sm text-muted">
            {shiprocket.on
              ? "Packing books the parcel with Shiprocket. The order moves to shipped when the courier picks it up, and to delivered when it arrives."
              : `Courier details are added with “Mark shipped”${parcel2 ? " (parcel 1)" : ""}.`}
          </p>
        )}
        {parcel2 && canPost && <Parcel2Form id={id} parcel={parcel2} />}

        {canPost && (
          <form action={post} className="space-y-3 border-t-[2px] border-ink/10 pt-4">
            <p className="font-mono text-xs font-bold uppercase">Post an update for the customer</p>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <Field label="Update" error={postState.fieldErrors?.message}>
                <input name="message" className={inputClass} placeholder="Reached the Mumbai hub" maxLength={300} />
              </Field>
              <Field label="Place" hint="Optional">
                <input name="location" className={inputClass} placeholder="Mumbai" maxLength={80} />
              </Field>
            </div>
            <Button type="submit" disabled={posting}>
              {posting ? "Posting…" : "Post update"}
            </Button>
            {postState.error && <Notice tone="error">{postState.error}</Notice>}
            {postState.ok && <Notice>{postState.ok}</Notice>}
          </form>
        )}

        {updates.length > 0 && (
          <ul className="space-y-2 border-t-[2px] border-ink/10 pt-4">
            {updates.map((u) => (
              <li key={u.id} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  <span className="font-bold">{u.message}</span>
                  <span className="block font-mono text-xs text-muted uppercase">{[u.location, when(u.created_at)].filter(Boolean).join(" · ")}</span>
                </span>
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => {
                    if (confirm("Remove this update? The customer will no longer see it.")) startRemove(async () => void (await deleteOrderUpdate(u.id, id)));
                  }}
                  className="font-mono text-xs font-bold text-red uppercase underline underline-offset-2"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
