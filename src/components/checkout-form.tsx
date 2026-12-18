"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { checkoutPrefill } from "@/app/(store)/account/actions";
import { applyCoupon, confirmPayment, startPayment, type StartResult } from "@/app/(store)/checkout/actions";
import { BagSummary, EmptyBag } from "@/components/bag-lines";
import { useBag } from "@/components/bag-provider";
import { findPhoto, ProductVisual } from "@/components/product-visual";
import { Pending } from "@/components/pending";
import { Button } from "@/components/ui";
import { INDIAN_STATES, normalisePhone, validateCheckout, type CheckoutDetails, type FieldErrors } from "@/lib/address";
import { lineKey } from "@/lib/bag";
import { stageTone, variantLabel } from "@/lib/design-helpers";
import { formatPrice } from "@/lib/format";
import { PAY_LOGO } from "@/lib/pay-logo";
import { shippingFor, type ShippingRule } from "@/lib/pricing";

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

type Second = Omit<CheckoutDetails, "email">;
const emptySecond: Second = { name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

function validateSecond(d: Second): FieldErrors {
  const e = validateCheckout({ ...d, email: "second@example.com" });
  for (const k of Object.keys(e) as (keyof FieldErrors)[]) e[k] = e[k]!.replace("your ", "their ");
  return e;
}

type Opened = Extract<StartResult, { ok: true }> & { fingerprint: string };

/* Razorpay's hosted payment sheet (docs/07): card and UPI details go straight to Razorpay. */
type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpaySheet = { open: () => void; on: (event: "payment.failed", cb: () => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpaySheet;
  }
}

let scriptPromise: Promise<boolean> | null = null;
function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  scriptPromise ??= new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
}

/** Keep at least this long on an order before reopening it, so a payment can't land after it expires. */
type Stage = "opening" | "confirming" | "done" | null;

const MIN_LEFT_MS = 3 * 60 * 1000;

function msLeft(expiresAt: string) {
  return Date.parse(expiresAt) - Date.now();
}

export function CheckoutForm({ shipping, paymentsReady }: { shipping: ShippingRule; paymentsReady: boolean }) {
  const router = useRouter();
  const { lines, total, clear } = useBag();
  const [details, setDetails] = useState(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage>(null);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const opened = useRef<Opened | null>(null);
  const [account, setAccount] = useState<string | null | undefined>(undefined);
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [splitOn, setSplitOn] = useState(false);
  const [second, setSecond] = useState<Second>(emptySecond);
  const [secondErrors, setSecondErrors] = useState<FieldErrors>({});
  const [toSecond, setToSecond] = useState<string[]>([]);
  const split = splitOn && lines.length >= 2;
  const secondKeys = toSecond.filter((k) => lines.some((l) => lineKey(l) === k));
  const bagKey = lines.map((l) => `${lineKey(l)}:${l.qty}`).join("|");

  async function tryCode(code = codeInput) {
    if (codeBusy || !code.trim()) return;
    setCodeBusy(true);
    setCouponMsg(null);
    try {
      const bag = lines.map(({ slug, colour, version, size, qty }) => ({ slug, colour, version, size, qty }));
      const res = await applyCoupon(bag, code);
      if (res.ok) {
        setCoupon({ code: res.code, discount: res.discount });
        setCodeInput("");
      } else {
        setCoupon(null);
        setCouponMsg(res.error);
      }
    } catch {
      setCouponMsg("Could not check that code. Try again.");
    } finally {
      setCodeBusy(false);
    }
  }

  // A percent code is worth a different amount once the bag changes: check it again.
  const appliedCode = coupon?.code;
  const lastBag = useRef(bagKey);
  useEffect(() => {
    if (lastBag.current === bagKey) return;
    const t = setTimeout(() => {
      lastBag.current = bagKey;
      if (appliedCode) void tryCode(appliedCode);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bagKey, appliedCode]);
  const touched = useRef(false);

  // Signed-in shoppers get their email and last delivery details filled in.
  useEffect(() => {
    let live = true;
    checkoutPrefill()
      .then((p) => {
        if (!live) return;
        setAccount(p?.email ?? null);
        if (p && !touched.current) setDetails((d) => ({ ...d, ...(p.details ?? {}), email: p.email }));
      })
      .catch(() => live && setAccount(null));
    return () => {
      live = false;
    };
  }, []);

  if (lines.length === 0) {
    // The bag empties the moment a payment is confirmed; keep the overlay up until the order page opens.
    if (stage) return <PayOverlay stage={stage} />;
    return (
      <div className="mt-8 max-w-md">
        <EmptyBag />
      </div>
    );
  }

  // Each parcel pays the shipping fee, unless the whole order ships free.
  const shippingFee = total === null ? null : shippingFor(total, shipping) * (split ? 2 : 1);
  const toPay = total === null ? null : total - (coupon?.discount ?? 0) + (shippingFee ?? 0);

  const set = (k: keyof CheckoutDetails) => (e: { target: { value: string } }) => {
    touched.current = true;
    const next = { ...details, [k]: e.target.value };
    setDetails(next);
    if (checked) setErrors(validateCheckout(next));
  };

  const setTwo = (k: keyof Second) => (e: { target: { value: string } }) => {
    const next = { ...second, [k]: e.target.value };
    setSecond(next);
    if (checked) setSecondErrors(validateSecond(next));
  };

  function toggleSplit(on: boolean) {
    setSplitOn(on);
    if (on && secondKeys.length === 0 && lines.length >= 2) setToSecond([lineKey(lines[lines.length - 1])]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = validateCheckout(details);
    setErrors(found);
    setChecked(true);
    if (split) {
      const foundTwo = validateSecond(second);
      setSecondErrors(foundTwo);
      if (Object.keys(found).length === 0 && Object.keys(foundTwo).length > 0) {
        setMessage({ tone: "error", text: "Check the second address." });
        setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
        return;
      }
      if (Object.keys(found).length === 0 && (secondKeys.length === 0 || secondKeys.length === lines.length)) {
        setMessage({
          tone: "error",
          text: secondKeys.length === 0 ? "Pick at least one item for the second address." : "Keep at least one item for your own address.",
        });
        return;
      }
    }
    setMessage(null);
    if (Object.keys(found).length > 0) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    if (!paymentsReady) return;

    setBusy(true);
    setStage("opening");
    try {
      if (!(await loadRazorpay()) || !window.Razorpay) {
        setMessage({ tone: "error", text: "The payment window could not load. Check your connection and try again." });
        return;
      }
      const bag = lines.map(({ slug, colour, version, size, qty }) => ({ slug, colour, version, size, qty }));
      const secondDelivery = split ? { address: second, lines: secondKeys } : null;
      const fingerprint = JSON.stringify([bag, details, coupon?.code ?? null, secondDelivery]);

      // Reopen the same order after a closed or failed sheet, while it still has time left.
      let order = opened.current;
      if (!order || order.fingerprint !== fingerprint || msLeft(order.expiresAt) < MIN_LEFT_MS) {
        const res = await startPayment(bag, details, coupon?.code ?? null, secondDelivery);
        if (!res.ok) {
          if (res.fieldErrors) setErrors(res.fieldErrors);
          if (res.secondErrors) setSecondErrors(res.secondErrors);
          if (res.coupon) {
            setCoupon(null);
            setCouponMsg(res.error);
          }
          setMessage({ tone: "error", text: res.error });
          return;
        }
        order = { ...res, fingerprint };
        opened.current = order;
      }
      openSheet(order, lines.reduce((n, l) => n + l.qty, 0));
    } catch {
      setMessage({ tone: "error", text: "Something went wrong. Nothing was charged. Try again." });
    } finally {
      setBusy(false);
      setStage((s) => (s === "opening" ? null : s));
    }
  }

  function openSheet(order: Opened, count: number) {
    const secondsLeft = Math.floor(msLeft(order.expiresAt) / 1000) - 90;
    const sheet = new window.Razorpay!({
      key: order.keyId,
      order_id: order.gatewayOrderId,
      amount: order.amount,
      currency: "INR",
      name: "VYBD",
      description: `${count} ${count === 1 ? "hoodie" : "hoodies"} · Order ${order.number}`,
      image: PAY_LOGO,
      prefill: { name: details.name, email: details.email, contact: `+91${normalisePhone(details.phone) ?? ""}` },
      notes: { order_number: order.number },
      theme: { color: "#c4161c", backdrop_color: "rgba(14, 14, 14, 0.82)" },
      // UPI first (how most people pay in India); EMI and pay-later are left out for hoodie-sized amounts.
      config: {
        display: {
          blocks: {
            upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] },
            other: {
              name: "Cards, netbanking & wallets",
              instruments: [{ method: "card" }, { method: "netbanking" }, { method: "wallet" }],
            },
          },
          sequence: ["block.upi", "block.other"],
          preferences: { show_default_blocks: false },
        },
      },
      timeout: Math.max(60, secondsLeft),
      handler: async (r: RazorpayResponse) => {
        setBusy(true);
        setMessage(null);
        setStage("confirming");
        // Razorpay only calls this after a successful payment, so whatever happens next the
        // money has moved: never offer a fresh payment, send the shopper to their order instead.
        const receipt = `/order/${order.number}?k=${order.accessKey}`;
        try {
          const res = await confirmPayment(order.orderId, order.accessKey, r.razorpay_payment_id, r.razorpay_signature);
          if (!res.ok && res.reason === "unverified") {
            setBusy(false);
            setStage(null);
            setMessage({ tone: "error", text: res.error });
            return;
          }
          // Confirmed, or not confirmed yet: the order page shows which and updates itself.
          setStage("done");
          opened.current = null;
          clear();
          router.push(res.ok ? `/order/${res.number}?k=${res.accessKey}` : receipt);
        } catch {
          // Lost connection or server error: same as "not confirmed yet".
          setStage("done");
          opened.current = null;
          clear();
          router.push(receipt);
        }
      },
      modal: {
        ondismiss: () =>
          setMessage((m) =>
            m?.tone === "info" ? m : { tone: "info", text: "Payment not completed. Your details are kept; pay when you're ready." },
          ),
      },
    });
    sheet.on("payment.failed", () =>
      setMessage({ tone: "error", text: "That payment didn't go through. Nothing was charged. Try again or use another method." }),
    );
    sheet.open();
  }

  return (
    <form noValidate onSubmit={submit} aria-busy={busy} className="mt-8 grid gap-8 md:grid-cols-[1.35fr_1fr]">
      {stage && <PayOverlay stage={stage} />}
      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="font-mono text-xs font-bold uppercase">01 · Contact</legend>
          {account === null && (
            <p className="rounded-xl border-[2.5px] border-dashed border-ink/40 px-3 py-2 text-sm">
              Bought from us before?{" "}
              <Link href="/sign-in?next=/checkout" className="font-bold underline underline-offset-2">
                Sign in
              </Link>{" "}
              to fill this in. Or just carry on as a guest.
            </p>
          )}
          {account && (
            <p className="font-mono text-[0.6875rem] text-muted uppercase">
              Signed in as <span className="font-bold text-ink">{account}</span>
            </p>
          )}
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

        {lines.length >= 2 && (
          <fieldset className="space-y-4">
            <legend className="font-mono text-xs font-bold uppercase">03 · Two addresses</legend>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border-[3px] border-ink bg-white p-3 shadow-hard-sm">
              <input
                type="checkbox"
                checked={splitOn}
                onChange={(e) => toggleSplit(e.target.checked)}
                className="mt-0.5 size-5 accent-[var(--color-red,#c4161c)]"
              />
              <span>
                <span className="block font-bold">Send some of this to someone else</span>
                <span className="text-sm text-muted">
                  One hoodie to you, one to them. Same order, same payment, two parcels.
                  {shipping.fee ? " Each parcel is shipped separately." : ""}
                </span>
              </span>
            </label>
            {split && (
              <>
                <ul className="space-y-2" aria-label="Where each item goes">
                  {lines.map((l) => {
                    const k = lineKey(l);
                    const theirs = secondKeys.includes(k);
                    const pick = (toThem: boolean) =>
                      setToSecond((prev) => (toThem ? [...prev.filter((x) => x !== k), k] : prev.filter((x) => x !== k)));
                    return (
                      <li key={k} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-ink/20 px-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold">{l.design.name}</span>
                          <span className="font-mono text-[0.6875rem] text-muted uppercase">
                            {variantLabel(l.design, l.colour, l.version, l.size)} · ×{l.qty}
                          </span>
                        </span>
                        <span className="flex gap-1" role="group" aria-label={`Send ${l.design.name} to`}>
                          {[false, true].map((toThem) => (
                            <button
                              key={String(toThem)}
                              type="button"
                              aria-pressed={theirs === toThem}
                              onClick={() => pick(toThem)}
                              className={`h-9 rounded-lg border-2 border-ink px-3 font-mono text-[11px] font-bold uppercase ${theirs === toThem ? "bg-ink text-paper" : "bg-white"}`}
                            >
                              {toThem ? "Them" : "Me"}
                            </button>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {lines.some((l) => l.qty > 1) && (
                  <p className="text-xs text-muted">An item with a quantity above 1 goes to one address as a whole.</p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Their full name" error={secondErrors.name}>
                    <input autoComplete="off" value={second.name} onChange={setTwo("name")} {...a(secondErrors.name)} />
                  </Field>
                  <Field label="Their mobile number" hint="For the courier" error={secondErrors.phone}>
                    <input type="tel" inputMode="tel" autoComplete="off" value={second.phone} onChange={setTwo("phone")} {...a(secondErrors.phone)} />
                  </Field>
                </div>
                <Field label="House number and street" error={secondErrors.line1}>
                  <input autoComplete="off" value={second.line1} onChange={setTwo("line1")} {...a(secondErrors.line1)} />
                </Field>
                <Field label="Area, landmark (optional)">
                  <input autoComplete="off" value={second.line2} onChange={setTwo("line2")} {...a()} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-[1fr_1fr_0.8fr]">
                  <Field label="City" error={secondErrors.city}>
                    <input autoComplete="off" value={second.city} onChange={setTwo("city")} {...a(secondErrors.city)} />
                  </Field>
                  <Field label="State" error={secondErrors.state}>
                    <select value={second.state} onChange={setTwo("state")} {...a(secondErrors.state)}>
                      <option value="">Choose</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="PIN code" error={secondErrors.pincode}>
                    <input inputMode="numeric" autoComplete="off" maxLength={6} value={second.pincode} onChange={setTwo("pincode")} {...a(secondErrors.pincode)} />
                  </Field>
                </div>
              </>
            )}
          </fieldset>
        )}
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
                  {split && secondKeys.includes(lineKey(l)) && <span className="text-red"> · to {second.name.trim().split(" ")[0] || "them"}</span>}
                </span>
              </span>
              <span className="font-mono text-sm font-bold">
                {l.unitPrice === null ? "—" : formatPrice(l.unitPrice * l.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t-[2.5px] border-dashed border-ink/25 pt-4">
          <BagSummary shippingFee={shippingFee} coupon={coupon} />
        </div>
        <div>
          {coupon ? (
            <p className="flex items-center justify-between gap-3 rounded-xl border-[2.5px] border-dashed border-red px-3 py-2 text-sm">
              <span>
                <span className="font-mono font-bold">{coupon.code}</span> applied
              </span>
              <button
                type="button"
                onClick={() => {
                  setCoupon(null);
                  setCouponMsg(null);
                }}
                className="font-bold underline underline-offset-2"
              >
                Remove
              </button>
            </p>
          ) : (
            <div className="flex gap-2">
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void tryCode();
                  }
                }}
                placeholder="Discount code"
                aria-label="Discount code"
                autoCapitalize="characters"
                maxLength={20}
                className="h-11 min-w-0 flex-1 rounded-xl border-[2.5px] border-ink px-3 font-mono text-sm font-bold uppercase outline-none focus:shadow-hard-red"
              />
              <button
                type="button"
                disabled={codeBusy || !codeInput.trim()}
                onClick={() => void tryCode()}
                className="h-11 rounded-xl border-[2.5px] border-ink bg-ink px-4 font-mono text-xs font-bold text-paper uppercase disabled:opacity-40"
              >
                {codeBusy ? "…" : "Apply"}
              </button>
            </div>
          )}
          {couponMsg && (
            <p role="alert" className="mt-2 text-xs font-bold text-red">
              {couponMsg}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" variant="dark" disabled={busy || toPay === null}>
          {busy ? "Opening secure payment…" : paymentsReady ? `Pay ${formatPrice(toPay)} →` : "Check details"}
        </Button>
        {message && (
          <p
            role={message.tone === "error" ? "alert" : "status"}
            className={`rounded-xl border-[2.5px] px-3 py-2 text-sm font-bold ${message.tone === "error" ? "border-red bg-red/10 text-red" : "border-ink bg-paper"}`}
          >
            {message.text}
          </p>
        )}
        {!paymentsReady && <Pending>Payments are not switched on yet. Nothing on this page is sent anywhere.</Pending>}
        <TrustStrip />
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

const STAGES = {
  opening: { title: "Locking it in", line: "Holding your hoodies and opening secure payment…" },
  confirming: { title: "Confirming", line: "Payment received. Checking it with Razorpay. Don't close this page." },
  done: { title: "Paid.", line: "It's yours. Opening your order…" },
} as const;

/** Full-screen VYBD moment before the payment sheet opens and after it closes. */
function PayOverlay({ stage }: { stage: Exclude<Stage, null> }) {
  const s = STAGES[stage];
  return (
    <div
      role="status"
      aria-live="assertive"
      className="pay-overlay fixed inset-0 z-[95] flex flex-col items-center justify-center gap-6 bg-ink/90 px-6 text-center text-paper backdrop-blur-sm"
    >
      <span className={`pay-badge relative flex size-24 items-center justify-center ${stage === "done" ? "is-done" : ""}`}>
        <span aria-hidden className="pay-ring absolute inset-0 rounded-full border-[5px] border-paper/20 border-t-red" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PAY_LOGO} alt="" className="size-14" />
      </span>
      <p className="font-display text-5xl leading-none uppercase">{s.title}</p>
      <p className="max-w-xs font-mono text-xs tracking-wide uppercase opacity-80">{s.line}</p>
    </div>
  );
}

/** Reassurance under the pay button: who handles the money and what can be used. */
function TrustStrip() {
  return (
    <div className="space-y-2.5 text-center">
      <p className="flex items-center justify-center gap-1.5 font-mono text-[0.6875rem] font-bold uppercase">
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
          <path d="M8 1a3.5 3.5 0 0 0-3.5 3.5V7H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1Zm2 6H6V4.5a2 2 0 1 1 4 0Z" />
        </svg>
        Secure payment by Razorpay
      </p>
      <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Ways to pay">
        {["UPI", "GPay", "PhonePe", "Cards", "RuPay", "Netbanking"].map((m) => (
          <li
            key={m}
            className="rounded-md border-[2px] border-ink bg-paper px-2 py-0.5 font-mono text-[0.625rem] font-bold uppercase"
          >
            {m}
          </li>
        ))}
      </ul>
      <p className="text-[0.6875rem] text-muted">Card and UPI details go straight to Razorpay. VYBD never sees or stores them.</p>
    </div>
  );
}
