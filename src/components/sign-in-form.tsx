"use client";

import { useActionState, useState } from "react";
import { sendCode, verifyCode, type SignInState } from "@/app/(store)/account/actions";
import { Button } from "@/components/ui";

const inputClass =
  "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none focus:shadow-hard-red aria-[invalid=true]:border-red";

/** Two steps, no password: email, then the code we send to it. */
export function SignInForm({ next }: { next?: string }) {
  const [sent, send, sending] = useActionState<SignInState, FormData>(sendCode, { step: "email" });
  const [checked, check, checking] = useActionState<SignInState, FormData>(verifyCode, { step: "code" });
  const [changing, setChanging] = useState(false);

  const email = sent.email ?? "";
  if (sent.step === "code" && !changing) {
    return (
      <form action={check} className="space-y-4" key={email}>
        <p className="text-sm">
          We sent a sign-in code to <span className="font-bold">{email}</span>. It can take a minute; check spam too.
        </p>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next ?? ""} />
        <label className="block">
          <span className="text-sm font-bold">Code</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={10}
            className={`${inputClass} font-mono text-xl tracking-[0.4em]`}
            aria-invalid={checked.error ? true : undefined}
          />
        </label>
        {checked.error && (
          <p role="alert" className="text-sm font-bold text-red">
            {checked.error}
          </p>
        )}
        <Button type="submit" disabled={checking} className="w-full">
          {checking ? "Checking…" : "Sign in →"}
        </Button>
        <button
          type="button"
          onClick={() => setChanging(true)}
          className="font-mono text-xs font-bold uppercase underline underline-offset-2"
        >
          Use another email or resend
        </button>
      </form>
    );
  }

  return (
    <form action={(f) => (setChanging(false), send(f))} className="space-y-4">
      <label className="block">
        <span className="text-sm font-bold">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={email}
          className={inputClass}
          aria-invalid={sent.error ? true : undefined}
        />
      </label>
      {sent.error && (
        <p role="alert" className="text-sm font-bold text-red">
          {sent.error}
        </p>
      )}
      <Button type="submit" disabled={sending} className="w-full">
        {sending ? "Sending code…" : "Email me a code →"}
      </Button>
      <p className="text-xs text-muted">No password. New here? Signing in creates your account.</p>
    </form>
  );
}
