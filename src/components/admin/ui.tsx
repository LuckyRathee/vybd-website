import type { ReactNode } from "react";

/* Shared admin building blocks: plainer than the shop, same type and outlines. */

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="mix font-display text-5xl leading-none uppercase md:text-6xl">{title}</h1>
        {sub && <p className="mt-2 font-mono text-xs text-muted uppercase">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard-sm ${className}`}>
      {title && <h2 className="mb-4 font-display text-2xl uppercase">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    live: "bg-red text-white",
    draft: "bg-paper text-ink",
    archived: "bg-charcoal text-paper",
    pending_payment: "bg-paper text-ink",
    expired: "bg-charcoal text-paper",
    payment_review: "bg-yellow-200 text-ink",
    paid: "bg-red text-white",
    packed: "bg-violet text-ink",
    shipped: "bg-blue text-white",
    delivered: "bg-ink text-paper",
    cancelled: "bg-charcoal text-paper",
    refunded: "bg-charcoal text-paper",
  };
  return (
    <span className={`inline-block rounded-md border-[2px] border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${tone[status] ?? "bg-white"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

export function Notice({ tone = "ok", children }: { tone?: "ok" | "error"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border-[2.5px] px-3 py-2 text-sm font-bold ${tone === "error" ? "border-red bg-red/10 text-red" : "border-ink bg-paper"}`}
    >
      {children}
    </p>
  );
}

export const inputClass =
  "mt-1.5 block h-11 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base outline-none focus:shadow-hard-red aria-[invalid=true]:border-red";

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-bold">{label}</span>
        {hint && <span className="font-mono text-[10px] text-muted uppercase">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs font-bold text-red">{error}</span>}
    </label>
  );
}

export function rupees(paise: number | null) {
  if (paise === null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}
