"use client";

import { useActionState, type ReactNode } from "react";
import { saveProfile, type ProfileState } from "@/app/(store)/account/actions";
import { INDIAN_STATES } from "@/lib/address";
import type { Profile } from "@/lib/customer";

const input =
  "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none focus:shadow-hard-red aria-[invalid=true]:border-red";

/** Name, mobile and delivery address: asked once, used to fill in every checkout. */
export function ProfileForm({ initial, email, next, isNew }: { initial: Profile; email: string; next: string; isNew: boolean }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, {});
  const fe = state.fieldErrors ?? {};
  const a = (k: keyof Profile) => ({ name: k, defaultValue: initial[k], className: input, "aria-invalid": fe[k] ? true : undefined });

  return (
    <form action={action} noValidate className="space-y-8">
      <input type="hidden" name="next" value={next} />
      <fieldset className="space-y-4">
        <legend className="font-mono text-xs font-bold uppercase">01 · You</legend>
        <Field label="Full name" error={fe.name}>
          <input autoComplete="name" {...a("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile number" hint="For delivery updates" error={fe.phone}>
            <input type="tel" inputMode="numeric" autoComplete="tel-national" {...a("phone")} />
          </Field>
          <Field label="Email" hint="Your sign-in">
            <input value={email} readOnly className={`${input} bg-paper text-muted`} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-mono text-xs font-bold uppercase">02 · Delivery address</legend>
        <Field label="House number and street" error={fe.line1}>
          <input autoComplete="address-line1" {...a("line1")} />
        </Field>
        <Field label="Area, landmark (optional)">
          <input autoComplete="address-line2" {...a("line2")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_0.8fr]">
          <Field label="City" error={fe.city}>
            <input autoComplete="address-level2" {...a("city")} />
          </Field>
          <Field label="State" error={fe.state}>
            <select autoComplete="address-level1" {...a("state")}>
              <option value="">Choose</option>
              {INDIAN_STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="PIN code" error={fe.pincode}>
            <input inputMode="numeric" autoComplete="postal-code" maxLength={6} {...a("pincode")} />
          </Field>
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="text-sm font-bold text-red">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex h-13 w-full items-center justify-center rounded-[12px] border-[3px] border-ink bg-red font-mono text-sm font-bold tracking-wide text-white uppercase shadow-hard transition-transform hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {pending ? "Saving…" : isNew ? "Save & continue →" : "Save details"}
      </button>
    </form>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-bold">{label}</span>
        {hint && <span className="font-mono text-[0.625rem] text-muted uppercase">{hint}</span>}
      </span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-xs font-bold text-red">
          {error}
        </span>
      )}
    </label>
  );
}
