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
};

const rs = (p: number | null) => (p === null ? "" : String(p / 100));

export function SettingsForm({ settings, canEdit }: { settings: Settings; canEdit: boolean }) {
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
