"use client";

import { useActionState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { clearAttention, updateOrderStatus } from "@/app/admin/order-actions";
import { Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui";

/** The next steps an order can take, as small forms. */
export function OrderControls({ id, status, isOwner }: { id: string; status: string; isOwner: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateOrderStatus.bind(null, id), {});
  const fe = state.fieldErrors ?? {};

  return (
    <Panel title="Next step">
      <div className="space-y-5">
        {status === "paid" && (
          <form action={action}>
            <input type="hidden" name="to" value="packed" />
            <Button type="submit" disabled={pending}>Mark packed</Button>
          </form>
        )}
        {status === "packed" && (
          <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <input type="hidden" name="to" value="shipped" />
            <Field label="Courier" error={fe.courier}>
              <input name="courier" className={inputClass} placeholder="Delhivery" />
            </Field>
            <Field label="Tracking number" error={fe.tracking}>
              <input name="tracking" className={`${inputClass} font-mono`} />
            </Field>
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
        {isOwner && ["paid", "packed", "delivered", "cancelled"].includes(status) && (
          <form action={action} className="grid gap-3 border-t-[2px] border-ink/10 pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="to" value="refunded" />
            <Field label="Razorpay refund ID" hint="Refund in the Razorpay dashboard first" error={fe.reference}>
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
