"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { authStep, type AuthState, type Mode } from "@/app/(store)/sign-in/actions";
import { refreshAccountBag } from "@/components/bag-provider";

const input =
  "mt-1.5 block h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-base shadow-hard-sm outline-none transition-shadow focus:shadow-hard-red aria-[invalid=true]:border-red";

const TITLES: Record<Mode, { title: ReactNode; sub: string }> = {
  signin: { title: <>Welcome <em>back</em></>, sub: "Sign in to see your orders and check out faster." },
  signup: { title: <>Join <em>VYBD</em></>, sub: "Track orders, save your address, check out in seconds." },
  confirm: { title: <>Check your <em>email</em></>, sub: "Enter the code we sent to finish creating your account." },
  forgot: { title: <>Reset <em>password</em></>, sub: "We'll email you a code to set a new one." },
  reset: { title: <>New <em>password</em></>, sub: "Enter the code from the email and choose a new password." },
  code: { title: <>Sign in with a <em>code</em></>, sub: "No password needed. We'll email you a one-time code." },
  "code-verify": { title: <>Check your <em>email</em></>, sub: "Enter the code we sent to sign in." },
};

/** The whole sign-in card: password sign-in and sign-up, reset, and email codes. */
export function SignInForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/account";
  const [state, act, pending] = useActionState<AuthState, FormData>(authStep, { mode: "signin" });

  // Lets the shopper switch screens without a server round trip; a new action result takes over again.
  const [override, setOverride] = useState<{ for: AuthState; mode: Mode } | null>(null);
  const mode = override?.for === state ? override.mode : state.mode;
  const go = (m: Mode) => setOverride({ for: state, mode: m });
  const fresh = override?.for === state; // switched screens: hide the previous screen's messages
  const error = fresh ? undefined : state.error;
  const notice = fresh ? undefined : state.notice;
  const email = state.email ?? "";
  const { title, sub } = TITLES[mode];
  const codeStep = mode === "confirm" || mode === "reset" || mode === "code-verify";

  if (state.done) return <GoOn to={state.done} />;

  return (
    <div className="w-full max-w-md">
      <h1 className="mix font-display text-[clamp(2.75rem,9vw,4.25rem)] leading-[0.9] uppercase">{title}</h1>
      <p className="mt-3 text-[0.9375rem] font-medium">{sub}</p>

      {(mode === "signin" || mode === "signup") && (
        <>
          <div role="tablist" aria-label="Sign in or create account" className="mt-7 mb-5 grid grid-cols-2 rounded-xl border-[3px] border-ink bg-white p-1">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => go(m)}
                className={`h-10 rounded-lg font-mono text-xs font-bold uppercase transition-colors ${mode === m ? "bg-ink text-paper" : "hover:bg-ink/5"}`}
              >
                {m === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>
        </>
      )}

      <form action={act} className={`space-y-4 ${codeStep || mode === "forgot" || mode === "code" ? "mt-7" : ""}`} key={mode}>
        <input type="hidden" name="intent" value={mode} />
        <input type="hidden" name="next" value={next} />

        {codeStep ? (
          <>
            <input type="hidden" name="email" value={email} />
            <p className="rounded-xl border-[2.5px] border-dashed border-ink/40 px-3 py-2 text-sm">
              Code sent to <span className="font-bold">{email}</span>. It can take a minute; check spam too.
            </p>
            <label className="block">
              <span className="text-sm font-bold">Code</span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={10}
                placeholder="••••••••"
                className={`${input} text-center font-mono text-2xl tracking-[0.45em]`}
                aria-invalid={error ? true : undefined}
              />
            </label>
            {mode === "reset" && <PasswordField label="New password" autoComplete="new-password" />}
          </>
        ) : (
          <>
            {mode === "signup" && (
              <>
                <label className="block">
                  <span className="text-sm font-bold">Full name</span>
                  <input name="name" autoComplete="name" required className={input} />
                </label>
                <label className="block">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold">Mobile number</span>
                    <span className="font-mono text-[0.625rem] text-muted uppercase">For delivery updates</span>
                  </span>
                  <span className="relative block">
                    <span className="pointer-events-none absolute top-1/2 left-3 mt-[3px] -translate-y-1/2 font-mono text-sm font-bold text-muted">
                      +91
                    </span>
                    <input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required maxLength={14} className={`${input} pl-12`} />
                  </span>
                </label>
              </>
            )}
            <label className="block">
              <span className="text-sm font-bold">Email</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={email}
                autoFocus={mode === "forgot" || mode === "code"}
                className={input}
                aria-invalid={error ? true : undefined}
              />
            </label>
            {mode === "signin" && (
              <PasswordField
                label="Password"
                autoComplete="current-password"
                extra={
                  <button type="button" onClick={() => go("forgot")} className="font-mono text-[0.6875rem] font-bold uppercase underline underline-offset-2">
                    Forgot password?
                  </button>
                }
              />
            )}
            {mode === "signup" && (
              <>
                <PasswordField label="Password" autoComplete="new-password" hint="8+ characters" />
              </>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="text-sm font-bold text-red">
            {error}
          </p>
        )}
        {notice && !error && (
          <p role="status" className="text-sm font-bold">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex h-13 w-full items-center justify-center rounded-[12px] border-[3px] border-ink bg-red font-mono text-sm font-bold tracking-wide text-white uppercase shadow-hard transition-transform hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
        >
          {pending || state.done ? "One sec…" : SUBMIT[mode]}
        </button>

        {codeStep && (
          <button
            type="submit"
            name="resend"
            value="1"
            formNoValidate
            className="w-full text-center font-mono text-[0.6875rem] font-bold uppercase underline underline-offset-2"
          >
            Send a new code
          </button>
        )}
      </form>

      <div className="mt-6 space-y-2 text-center text-sm">
        {(mode === "signin" || mode === "signup") && (
          <button type="button" onClick={() => go("code")} className="font-bold underline underline-offset-2">
            Email me a sign-in code instead
          </button>
        )}
        {mode !== "signin" && mode !== "signup" && (
          <button type="button" onClick={() => go("signin")} className="font-bold underline underline-offset-2">
            ← Back to sign in
          </button>
        )}
        <p className="text-xs text-muted">Guest checkout always works. An account is optional.</p>
      </div>
    </div>
  );
}

const SUBMIT: Record<Mode, string> = {
  signin: "Sign in →",
  signup: "Create account →",
  confirm: "Confirm email →",
  forgot: "Email me a reset code →",
  reset: "Set password & sign in →",
  code: "Email me a code →",
  "code-verify": "Sign in →",
};

function PasswordField({
  label,
  autoComplete,
  hint,
  extra,
}: {
  label: string;
  autoComplete: string;
  hint?: string;
  extra?: ReactNode;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={`pw-${autoComplete}`} className="text-sm font-bold">
          {label}
        </label>
        {hint && <span className="font-mono text-[0.625rem] text-muted uppercase">{hint}</span>}
        {extra}
      </div>
      <div className="relative">
        <input
          id={`pw-${autoComplete}`}
          name="password"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={autoComplete === "current-password" ? undefined : 8}
          className={`${input} pr-16`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute top-1/2 right-2 mt-[3px] -translate-y-1/2 rounded-md px-2 py-1 font-mono text-[0.625rem] font-bold uppercase hover:bg-ink/5"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

/**
 * Signed in: bring the account's saved bag onto this device (adding anything
 * picked as a guest), then move on. Used both right after signing in and when
 * someone already signed in opens the sign-in page.
 */
export function GoOn({ to }: { to: string }) {
  useEffect(() => {
    void refreshAccountBag().finally(() => window.location.replace(to));
  }, [to]);
  return (
    <p role="status" className="mt-7 font-mono text-xs font-bold uppercase">
      Signing you in…
    </p>
  );
}
