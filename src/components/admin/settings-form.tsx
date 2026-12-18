"use client";

import { useActionState } from "react";
import { updateSettings, type ActionState } from "@/app/admin/actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

export type Settings = {
  announcement: string;
  shipping_fee: number | null;
  free_shipping_threshold: number | null;
  support_email: string | null;
  support_whatsapp: string | null;
  support_hours: string | null;
  shiprocket_pickup: string | null;
  parcel_weight_g: number;
  box_length_cm: number;
  box_breadth_cm: number;
  box_height_cm: number;
};

const rs = (p: number | null) => (p === null ? "" : String(p / 100));

export function SettingsForm({ settings, canEdit, shiprocketLogin }: { settings: Settings; canEdit: boolean; shiprocketLogin: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSettings, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-6">
      <fieldset disabled={!canEdit} className="space-y-6 disabled:opacity-70">
        <Panel title="Shop">
          <Field label="Announcement strip" hint="Top of every page" error={fe.announcement}>
            <input name="announcement" defaultValue={settings.announcement} maxLength={80} className={inputClass} />
          </Field>
        </Panel>
        <Panel title="Shipping">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shipping fee (₹)" hint="Empty = free shipping" error={fe.shipping_fee}>
              <input name="shipping_fee" inputMode="decimal" defaultValue={rs(settings.shipping_fee)} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Free shipping from (₹)" hint="Empty = never free" error={fe.free_shipping_threshold}>
              <input
                name="free_shipping_threshold"
                inputMode="decimal"
                defaultValue={rs(settings.free_shipping_threshold)}
                className={`${inputClass} font-mono`}
              />
            </Field>
          </div>
        </Panel>
        <Panel title="Shiprocket">
          <p className="mb-4 text-sm">
            {shiprocketLogin
              ? settings.shiprocket_pickup
                ? "On. Marking an order packed books it with Shiprocket: courier, tracking number, pickup and label."
                : "The login is set. Add the pickup location to turn it on."
              : "Off: the Shiprocket API login isn't set on the server yet."}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pickup location" hint="Its nickname in Shiprocket → Settings → Pickup Addresses. Empty = off" error={fe.shiprocket_pickup}>
              <input name="shiprocket_pickup" defaultValue={settings.shiprocket_pickup ?? ""} maxLength={60} className={inputClass} />
            </Field>
            <Field label="Weight per packed hoodie (g)" error={fe.parcel_weight_g}>
              <input name="parcel_weight_g" inputMode="numeric" defaultValue={settings.parcel_weight_g} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Box length (cm)" error={fe.box_length_cm}>
              <input name="box_length_cm" inputMode="numeric" defaultValue={settings.box_length_cm} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Box width (cm)" error={fe.box_breadth_cm}>
              <input name="box_breadth_cm" inputMode="numeric" defaultValue={settings.box_breadth_cm} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Box height per hoodie (cm)" hint="Grows with each hoodie in the parcel" error={fe.box_height_cm}>
              <input name="box_height_cm" inputMode="numeric" defaultValue={settings.box_height_cm} className={`${inputClass} font-mono`} />
            </Field>
          </div>
        </Panel>
        <Panel title="Support contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Support email" error={fe.support_email}>
              <input name="support_email" type="email" defaultValue={settings.support_email ?? ""} className={inputClass} />
            </Field>
            <Field label="WhatsApp number" error={fe.support_whatsapp}>
              <input name="support_whatsapp" type="tel" defaultValue={settings.support_whatsapp ?? ""} className={inputClass} />
            </Field>
            <Field label="Support hours" hint="e.g. Mon–Sat, 10am–7pm">
              <input name="support_hours" defaultValue={settings.support_hours ?? ""} className={inputClass} />
            </Field>
          </div>
        </Panel>
      </fieldset>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice>{state.ok}</Notice>}
      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
      ) : (
        <p className="text-sm text-muted">Only the owner can change settings.</p>
      )}
    </form>
  );
}
