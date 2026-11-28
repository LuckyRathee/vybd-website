"use client";

import { useState } from "react";
import { Pending } from "@/components/pending";
import { Button } from "@/components/ui";
import { normalisePhone } from "@/lib/address";

/** Lookup form. Results arrive once orders are stored (docs/07); nothing is sent yet. */
export function TrackForm() {
  const [order, setOrder] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (order.trim().length < 4) return setError("Enter the order number from your confirmation email.");
    if (!normalisePhone(phone)) return setError("Enter the 10-digit mobile number used at checkout.");
    setError(null);
    setSubmitted(true);
  }

  const input =
    "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none focus:shadow-hard-red";

  return (
    <form noValidate onSubmit={submit} className="space-y-4 rounded-2xl border-[3px] border-ink bg-white p-5 shadow-hard">
      <label className="block">
        <span className="text-sm font-bold">Order number</span>
        <input value={order} onChange={(e) => setOrder(e.target.value)} className={`${input} font-mono uppercase`} autoComplete="off" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Mobile number</span>
        <input type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} autoComplete="tel-national" />
      </label>
      {error && (
        <p role="alert" className="text-sm font-bold text-red">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full">
        Track order →
      </Button>
      {submitted && (
        <div role="status">
          <Pending>Order lookup connects once orders are stored in the database. Nothing was sent.</Pending>
        </div>
      )}
    </form>
  );
}
