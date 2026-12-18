"use client";

import { useActionState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { clearAttention, keepReviewedOrder, updateOrderStatus } from "@/app/admin/order-actions";
import { ShippingFields, type Shipment } from "@/components/admin/shipment-panel";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

/** The next steps an order can take, as small forms. */
export function OrderControls({ id, status, isOwner, shipment }: { id: string; status: string; isOwner: boolean; shipment?: Shipment }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateOrderStatus.bind(null, id), {});
  const fe = state.fieldErrors ?? {};
  const [keep, keepAction, keeping] = useActionState<ActionState, FormData>(() => keepReviewedOrder(id), {});

  return (
    <Panel title="Next step">
      <div className="space-y-5">
        {status === "payment_review" && (
          <div className="space-y-3">
            <p className="text-sm">
              Paid after its hold ran out, and a size sold out since. Either add stock in Designs and keep the order, or
              refund it in Razorpay and record the refund below.
            </p>
            <form action={keepAction}>
              <Button type="submit" disabled={keeping}>{keeping ? "Checking stock…" : "Stock added: keep order"}</Button>
            </form>
            {keep.error && <Notice tone="error">{keep.error}</Notice>}
            {keep.ok && <Notice>{keep.ok}</Notice>}
          </div>
        )}
        {status === "paid" && (
          <form action={action}>
            <input type="hidden" name="to" value="packed" />
            <Button type="submit" disabled={pending}>Mark packed</Button>
          </form>
        )}
        {status === "packed" && (
          <form action={action} className="space-y-3">
            <input type="hidden" name="to" value="shipped" />
            <ShippingFields initial={shipment} fe={fe} />
            <Button type="submit" disabled={pending}>Mark shipped</Button>
          </form>
        )}
        {status === "shipped" && (
          <form action={action}>
            <input type="hidden" name="to" value="delivered" />
            <Button type="submit" disabled={pending}>Mark delivered</Button>
          </form>
        )}
        {(status === "paid" || status === "packed") && (
          <form
            action={action}
            onSubmit={(e) => {
              if (!confirm("Cancel this order? Its hoodies go back into stock. Refund the money in Razorpay separately.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="to" value="cancelled" />
            <Button type="submit" variant="secondary" disabled={pending}>Cancel order</Button>
          </form>
        )}
        {isOwner && ["paid", "packed", "delivered", "cancelled", "payment_review"].includes(status) && (
          <form action={action} className="grid gap-3 border-t-[2px] border-ink/10 pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="to" value="refunded" />
            <Field label="Razorpay refund ID" hint="Refund in the Razorpay dashboard first; checked with Razorpay" error={fe.reference}>
              <input name="reference" className={`${inputClass} font-mono`} placeholder="rfnd_…" />
            </Field>
            <Button type="submit" variant="secondary" disabled={pending}>Mark refunded</Button>
          </form>
        )}
        {["expired", "refunded", "pending_payment"].includes(status) && <p className="text-sm text-muted">Nothing to do.</p>}
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice>{state.ok}</Notice>}
      </div>
    </Panel>
  );
}

export function ClearAttention({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await clearAttention(id)))}
      className="font-mono text-xs font-bold uppercase underline underline-offset-2"
    >
      Mark handled
    </button>
  );
}
