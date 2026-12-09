"use client";

import { useActionState } from "react";
import { trackOrder, type TrackState } from "@/app/(store)/track/actions";
import { OrderTracking } from "@/components/order-tracking";
import { Button } from "@/components/ui";

/** Order number + checkout mobile → the order's progress and courier details. */
export function TrackForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, {});

  const input =
    "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none focus:shadow-hard-red";

  return (
    <div className="space-y-6">
      <form action={action} noValidate className="space-y-4 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard">
        <label className="block">
          <span className="text-sm font-bold">Order number</span>
          <input
            name="order"
            defaultValue={state.order}
            key={`o${state.order ?? ""}`}
            className={`${input} font-mono uppercase`}
            placeholder="VYBD-1001"
            autoComplete="off"
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">Mobile number</span>
          <input
            name="phone"
            type="tel"
            inputMode="numeric"
            defaultValue={state.phone}
            key={`p${state.phone ?? ""}`}
            className={input}
            autoComplete="tel-national"
          />
        </label>
        {state.error && (
          <p role="alert" className="text-sm font-bold text-red">
            {state.error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Looking…" : "Track order →"}
        </Button>
      </form>
      {state.tracking && (
        <div role="status">
          <OrderTracking t={state.tracking} />
        </div>
      )}
    </div>
  );
}
