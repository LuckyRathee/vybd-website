import { day, STATUS_LABEL, type Tracking, when } from "@/lib/shipping";

/** An order's journey for the shopper: steps, courier details and staff updates. */
export function OrderTracking({ t, showItems = true }: { t: Tracking; showItems?: boolean }) {
  const reached = t.steps.filter((s) => s.at).length;
  const stopped = t.status === "cancelled" || t.status === "refunded";

  return (
    <div className="space-y-5 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-sm uppercase">
          Order <span className="font-bold">{t.number}</span>
        </p>
        <p className={`font-display text-2xl uppercase ${stopped ? "text-muted" : "text-red"}`}>{STATUS_LABEL[t.status] ?? t.status}</p>
      </div>

      <ol className={`grid gap-2 ${t.steps.length === 4 ? "grid-cols-4" : "grid-cols-2"}`} aria-label="Progress">
        {t.steps.map((s, i) => {
          const done = Boolean(s.at);
          const current = i === reached - 1;
          return (
            <li key={s.label} aria-current={current ? "step" : undefined}>
              <span className={`block h-2 rounded-full border-2 border-ink ${done ? (stopped && i > 0 ? "bg-ink" : "bg-red") : "bg-paper"}`} />
              <span className={`mt-1.5 block font-mono text-[0.625rem] leading-tight uppercase sm:text-[0.6875rem] ${done ? "font-bold" : "text-muted"}`}>
                {s.label}
              </span>
              {s.at && <span className="block font-mono text-[0.625rem] text-muted">{when(s.at)}</span>}
            </li>
          );
        })}
      </ol>

      {t.trackingNumber && (
        <div className="space-y-3 rounded-xl border-[2.5px] border-dashed border-ink/30 p-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[0.625rem] font-bold text-muted uppercase">Courier</dt>
              <dd className="font-bold">{t.courier}</dd>
            </div>
            <div>
              <dt className="font-mono text-[0.625rem] font-bold text-muted uppercase">Tracking number</dt>
              <dd className="font-mono font-bold break-all">{t.trackingNumber}</dd>
            </div>
            {t.expectedDelivery && t.status === "shipped" && (
              <div>
                <dt className="font-mono text-[0.625rem] font-bold text-muted uppercase">Expected by</dt>
                <dd className="font-bold">{day(t.expectedDelivery)}</dd>
              </div>
            )}
          </dl>
          {t.trackingUrl ? (
            <a
              href={t.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center rounded-[12px] border-[3px] border-ink bg-red px-5 font-mono text-xs font-bold tracking-wide text-white uppercase shadow-hard-sm transition-transform hover:-translate-y-0.5"
            >
              Track on {t.courier} ↗
            </a>
          ) : (
            <p className="text-xs text-muted">Use this tracking number on {t.courier}&apos;s website for live updates.</p>
          )}
        </div>
      )}

      {!t.trackingNumber && !stopped && (
        <p className="text-sm">
          {t.status === "paid" ? "We're getting your order ready." : "Packed and waiting for pickup."} Courier details show here once it ships to{" "}
          {t.city}.
        </p>
      )}

      {t.updates.length > 0 && (
        <div>
          <p className="font-mono text-xs font-bold uppercase">Updates</p>
          <ul className="mt-2 space-y-2 border-l-[3px] border-ink/15 pl-4">
            {t.updates.map((u, i) => (
              <li key={i} className="relative text-sm">
                <span className={`absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full border-2 border-ink ${i === 0 ? "bg-red" : "bg-paper"}`} />
                <span className="font-bold">{u.message}</span>
                <span className="block font-mono text-[0.6875rem] text-muted uppercase">
                  {[u.location, when(u.at)].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showItems && t.items.length > 0 && (
        <ul className="space-y-1 border-t-[2.5px] border-dashed border-ink/25 pt-3 text-sm">
          {t.items.map((l, i) => (
            <li key={i}>
              <span className="font-bold">{l.name}</span> ×{l.quantity}
              <span className="block font-mono text-[0.6875rem] text-muted uppercase">{l.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
