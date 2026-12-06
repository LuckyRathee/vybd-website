"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BagSummary, EmptyBag } from "@/components/bag-lines";
import { useBag } from "@/components/bag-provider";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Pending } from "@/components/pending";
import { Button } from "@/components/ui";
import { INDIAN_STATES, validateCheckout, type CheckoutDetails, type FieldErrors } from "@/lib/address";
import { lineKey } from "@/lib/bag";
import { stageTone, variantLabel } from "@/lib/design-helpers";
import { formatPrice } from "@/lib/format";

/**
 * Payments go live only when both of these exist (docs/07):
 * - Razorpay test keys on the server
 * - the order database, so every payment has an order and reserved stock
 * Until then the details are validated but nothing is sent anywhere.
 */
const PAYMENTS_READY = false;

const empty: CheckoutDetails = {
  name: "",
  phone: "",
  email: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
};

export function CheckoutForm() {
  const { lines, subtotal } = useBag();
  const [details, setDetails] = useState(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [checked, setChecked] = useState(false);

  if (lines.length === 0) {
    return (
      <div className="mt-8 max-w-md">
        <EmptyBag />
      </div>
    );
  }

  const set = (k: keyof CheckoutDetails) => (e: { target: { value: string } }) => {
    const next = { ...details, [k]: e.target.value };
    setDetails(next);
    if (checked) setErrors(validateCheckout(next));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validateCheckout(details);
    setErrors(found);
    setChecked(true);
    if (Object.keys(found).length > 0) {
      const first = document.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.focus();
    }
  }

  const valid = checked && Object.keys(errors).length === 0;

  return (
    <form noValidate onSubmit={submit} className="mt-8 grid gap-8 md:grid-cols-[1.35fr_1fr]">
      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="font-mono text-xs font-bold uppercase">01 · Contact</legend>
          <Field label="Full name" error={errors.name}>
            <input autoComplete="name" value={details.name} onChange={set("name")} {...a(errors.name)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mobile number" hint="For delivery updates" error={errors.phone}>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={details.phone}
                onChange={set("phone")}
                {...a(errors.phone)}
              />
            </Field>
            <Field label="Email" error={errors.email}>
              <input
                type="email"
                autoComplete="email"
                value={details.email}
                onChange={set("email")}
                {...a(errors.email)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="font-mono text-xs font-bold uppercase">02 · Delivery address</legend>
          <Field label="House number and street" error={errors.line1}>
            <input autoComplete="address-line1" value={details.line1} onChange={set("line1")} {...a(errors.line1)} />
          </Field>
          <Field label="Area, landmark (optional)">
            <input autoComplete="address-line2" value={details.line2} onChange={set("line2")} {...a()} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_0.8fr]">
            <Field label="City" error={errors.city}>
              <input autoComplete="address-level2" value={details.city} onChange={set("city")} {...a(errors.city)} />
            </Field>
            <Field label="State" error={errors.state}>
              <select autoComplete="address-level1" value={details.state} onChange={set("state")} {...a(errors.state)}>
                <option value="">Choose</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="PIN code" error={errors.pincode}>
              <input
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={details.pincode}
                onChange={set("pincode")}
                {...a(errors.pincode)}
              />
            </Field>
          </div>
        </fieldset>
      </div>

      <aside className="h-fit space-y-5 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard md:sticky md:top-28">
        <h2 className="mix font-display text-3xl uppercase">
          Order <em>summary</em>
        </h2>
        <ul className="space-y-3">
          {lines.map((l) => (
            <li key={lineKey(l)} className="flex items-center gap-3">
              <span
                className={`relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg ${thumbBg(l)}`}
              >
                <ProductVisual
                  design={l.design}
                  version={l.version}
                  colour={l.colour}
                  sizes="48px"
                  artClassName="w-10"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{l.design.name}</span>
                <span className="font-mono text-[0.6875rem] text-muted uppercase">
                  {variantLabel(l.design, l.colour, l.version, l.size)} · ×{l.qty}
                </span>
              </span>
              <span className="font-mono text-sm font-bold">
                {l.unitPrice === null ? "—" : formatPrice(l.unitPrice * l.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t-[2.5px] border-dashed border-ink/25 pt-4">
          <BagSummary />
          <Pending q="Q15">The shipping fee and any free-shipping threshold are added here once they are set.</Pending>
        </div>

        <Button type="submit" className="w-full">
          {valid ? "Details look good ✓" : "Check details"}
        </Button>
        <Button
          type="button"
          disabled={!PAYMENTS_READY || !valid || subtotal === null}
          className="w-full"
          variant="dark"
        >
          Pay with Razorpay →
        </Button>
        {!PAYMENTS_READY && (
          <Pending>
            Payments switch on once the Razorpay test keys and the order database are connected. Nothing on this page is
            sent anywhere yet.
          </Pending>
        )}
        <p className="text-center font-mono text-[0.6875rem] text-muted uppercase">UPI · Cards · Netbanking · Wallets</p>
        <p className="text-center text-xs">
          <Link href="/bag" className="underline underline-offset-2">
            Edit bag
          </Link>
        </p>
      </aside>
    </form>
  );
}

const inputClass =
  "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none focus:shadow-hard-red aria-[invalid=true]:border-red";

function a(error?: string) {
  return { className: inputClass, "aria-invalid": error ? true : undefined } as const;
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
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

/** Light backing behind photos of dark hoodies so they don't vanish into the thumbnail. */
function thumbBg(l: { design: Parameters<typeof findPhoto>[0]; version: "a" | "b"; colour: string }) {
  const photo = !!findPhoto(l.design, "front", l.version, l.colour);
  return stageTone(l.design, l.colour, photo) === "light" ? "bg-[#e6dfd1]" : "bg-ink";
}
