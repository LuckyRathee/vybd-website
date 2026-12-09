"use client";

import { useActionState, useState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { createCoupon, deleteCoupon, setCouponActive } from "@/app/admin/coupon-actions";
import { Field, inputClass, Notice, Panel, rupees } from "@/components/admin/ui";
import { Button } from "@/components/ui";
import type { Coupon } from "@/lib/coupons";

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function stateOf(c: Coupon): { label: string; tone: string } {
  const now = Date.now();
  if (!c.active) return { label: "Paused", tone: "bg-ink/10" };
  if (c.ends_at && Date.parse(c.ends_at) <= now) return { label: "Ended", tone: "bg-ink/10" };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { label: "Used up", tone: "bg-ink/10" };
  if (c.starts_at && Date.parse(c.starts_at) > now) return { label: "Scheduled", tone: "bg-yellow-200" };
  return { label: "Live", tone: "bg-green-200" };
}

export function CouponList({ coupons, canEdit }: { coupons: Coupon[]; canEdit: boolean }) {
  const [msg, setMsg] = useState<ActionState>({});
  const [pending, start] = useTransition();
  if (coupons.length === 0) return <p className="text-sm">No codes yet. Create one to get started.</p>;

  return (
    <div className="space-y-3">
      {msg.error && <Notice tone="error">{msg.error}</Notice>}
      {msg.ok && <Notice>{msg.ok}</Notice>}
      <ul className="divide-y-2 divide-ink/10">
        {coupons.map((c) => {
          const st = stateOf(c);
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold">{c.code}</span>
                  <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${st.tone}`}>{st.label}</span>
                </p>
                <p className="text-sm">
                  {c.kind === "percent" ? `${c.value}% off` : `${rupees(c.value)} off`}
                  {c.min_order > 0 && ` · orders of ${rupees(c.min_order)}+`}
                </p>
                <p className="font-mono text-[11px] text-muted uppercase">
                  Used {c.used_count}
                  {c.max_uses !== null && ` of ${c.max_uses}`}
                  {c.starts_at && ` · from ${dateFmt.format(new Date(c.starts_at))}`}
                  {c.ends_at && ` · until ${dateFmt.format(new Date(c.ends_at))}`}
                </p>
              </div>
              {canEdit && (
                <div className="flex gap-3 font-mono text-xs font-bold uppercase">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => setMsg(await setCouponActive(c.id, !c.active)))}
                    className="underline underline-offset-2"
                  >
                    {c.active ? "Pause" : "Resume"}
                  </button>
                  {c.used_count === 0 && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (confirm(`Delete ${c.code}?`)) start(async () => setMsg(await deleteCoupon(c.id)));
                      }}
                      className="text-red underline underline-offset-2"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function CouponForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCoupon, {});
  const [kind, setKind] = useState<"percent" | "flat">("percent");
  const fe = state.fieldErrors ?? {};
  return (
    <Panel title="New code">
      <form action={action} key={state.ok ?? "form"} className="space-y-4">
        <Field label="Code" hint="Letters and numbers" error={fe.code}>
          <input
            name="code"
            required
            maxLength={20}
            placeholder="WINTER10"
            onChange={(e) => (e.target.value = e.target.value.toUpperCase())}
            aria-invalid={!!fe.code}
            className={`${inputClass} font-mono uppercase`}
          />
        </Field>
        <fieldset>
          <legend className="text-sm font-bold">Discount</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(["percent", "flat"] as const).map((k) => (
              <label
                key={k}
                className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border-[3px] border-ink font-mono text-xs font-bold uppercase ${kind === k ? "bg-ink text-paper" : "bg-white"}`}
              >
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                {k === "percent" ? "% off" : "₹ off"}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={kind === "percent" ? "Percent off" : "Amount off (₹)"} hint={kind === "percent" ? "1 to 90" : ""} error={fe.value}>
          <input name="value" required inputMode="decimal" placeholder={kind === "percent" ? "10" : "500"} aria-invalid={!!fe.value} className={`${inputClass} font-mono`} />
        </Field>
        <Field label="Minimum order (₹)" hint="Optional" error={fe.min_order}>
          <input name="min_order" inputMode="decimal" placeholder="0" aria-invalid={!!fe.min_order} className={`${inputClass} font-mono`} />
        </Field>
        <Field label="Number of uses" hint="Empty = unlimited" error={fe.max_uses}>
          <input name="max_uses" inputMode="numeric" placeholder="100" aria-invalid={!!fe.max_uses} className={`${inputClass} font-mono`} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" hint="Optional" error={fe.starts_on}>
            <input type="date" name="starts_on" className={inputClass} />
          </Field>
          <Field label="Ends" hint="Optional" error={fe.ends_on}>
            <input type="date" name="ends_on" aria-invalid={!!fe.ends_on} className={inputClass} />
          </Field>
        </div>
        <p className="text-xs text-muted">
          Codes come off after the pair price. Shipping isn&apos;t discounted. A use counts once the order is paid.
        </p>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice>{state.ok}</Notice>}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Creating…" : "Create code"}
        </Button>
      </form>
    </Panel>
  );
}
