"use server";

import { normalisePhone } from "@/lib/address";
import { getProfile } from "@/lib/customer";
import { sessionClient } from "@/lib/supabase/session";

/*
 * Shopper sign-in (docs/12, D23). Two ways in, one account per email:
 *   email + password, or a one-time code sent to the email.
 * Every code-based step (confirming a new account, resetting a password,
 * passwordless sign-in) uses the code in the Supabase email templates.
 */

export type Mode = "signin" | "signup" | "confirm" | "forgot" | "reset" | "code" | "code-verify";
/** `done` is where to go once signed in; the page then reloads so the saved bag loads. */
export type AuthState = { mode: Mode; email?: string; error?: string; notice?: string; done?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE = /^\d{6,10}$/;

/** Only send people back to pages of this site. */
async function safeNext(raw: unknown): Promise<string> {
  const next = typeof raw === "string" ? raw : "";
  return /^\/(?!\/)[\w\-/?=&.]*$/.test(next) && !next.startsWith("/sign-in") ? next : "/account";
}

/** New accounts (no saved details yet) fill in name, mobile and address first. */
async function landing(userId: string | undefined, next: string): Promise<AuthState> {
  const done = userId && (await getProfile(userId)) ? next : `/account/details?next=${encodeURIComponent(next)}`;
  return { mode: "signin", done };
}

function tooMany(message: string) {
  return /rate|seconds|too many/i.test(message);
}

export async function authStep(prev: AuthState, form: FormData): Promise<AuthState> {
  const intent = (form.get("resend") ? "resend" : String(form.get("intent") ?? "")) as Mode | "resend";
  const email = String(form.get("email") ?? prev.email ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(form.get("password") ?? "");
  const token = String(form.get("code") ?? "").replace(/\s/g, "");
  const next = await safeNext(form.get("next"));
  const supabase = await sessionClient();

  const needEmail = (mode: Mode): AuthState | null =>
    EMAIL.test(email) ? null : { mode, email, error: "Enter a valid email address." };

  switch (intent) {
    case "signin": {
      const bad = needEmail("signin");
      if (bad) return bad;
      if (!password) return { mode: "signin", email, error: "Enter your password." };
      const { data: signedIn, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (/not confirmed/i.test(error.message)) {
          await supabase.auth.resend({ type: "signup", email });
          return { mode: "confirm", email, notice: "Confirm your email first. We just sent you a code." };
        }
        return { mode: "signin", email, error: "Email or password is wrong. No password yet? Use “Forgot password” to set one." };
      }
      return landing(signedIn.user?.id, next);
    }

    case "signup": {
      const bad = needEmail("signup");
      if (bad) return bad;
      const name = String(form.get("name") ?? "").trim().slice(0, 80);
      const phone = normalisePhone(String(form.get("phone") ?? ""));
      if (name.length < 2) return { mode: "signup", email, error: "Enter your full name." };
      if (!phone) return { mode: "signup", email, error: "Enter a 10-digit Indian mobile number." };
      if (password.length < 8) return { mode: "signup", email, error: "Use at least 8 characters for your password." };
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, phone } } });
      if (error) {
        if (tooMany(error.message)) return { mode: "signup", email, error: "Too many tries. Wait a minute, then try again." };
        if (/weak|pwned|password/i.test(error.message)) return { mode: "signup", email, error: "Pick a stronger password." };
        return { mode: "signup", email, error: "Could not create the account. Try again shortly." };
      }
      // An email that already has an account comes back with no identities and no email is sent.
      if (data.user && data.user.identities?.length === 0) {
        return { mode: "signin", email, error: "You already have an account. Sign in, or use “Forgot password”." };
      }
      if (data.session) return landing(data.user?.id, next);
      return { mode: "confirm", email, notice: "We sent a code to confirm your email." };
    }

    case "confirm": {
      if (!CODE.test(token)) return { mode: "confirm", email, error: "Enter the code from the email." };
      const { data: confirmed, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
      if (error) return { mode: "confirm", email, error: "That code is wrong or has expired." };
      return landing(confirmed.user?.id, next);
    }

    case "forgot": {
      const bad = needEmail("forgot");
      if (bad) return bad;
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error && tooMany(error.message)) return { mode: "forgot", email, error: "Too many tries. Wait a minute, then try again." };
      // Same answer whether or not the email has an account.
      return { mode: "reset", email, notice: "If that email has an account, a reset code is on its way." };
    }

    case "reset": {
      if (!CODE.test(token)) return { mode: "reset", email, error: "Enter the code from the email." };
      if (password.length < 8) return { mode: "reset", email, error: "Use at least 8 characters for your new password." };
      const { data: recovered, error } = await supabase.auth.verifyOtp({ email, token, type: "recovery" });
      if (error) return { mode: "reset", email, error: "That code is wrong or has expired." };
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) return { mode: "reset", email, error: "Code accepted, but that password can't be used. Pick a stronger one." };
      return landing(recovered.user?.id, next);
    }

    case "code": {
      const bad = needEmail("code");
      if (bad) return bad;
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (error) {
        return {
          mode: "code",
          email,
          error: tooMany(error.message) ? "Too many codes asked for. Wait a minute, then try again." : "Could not send the code. Try again shortly.",
        };
      }
      return { mode: "code-verify", email, notice: "We sent you a sign-in code." };
    }

    case "code-verify": {
      if (!CODE.test(token)) return { mode: "code-verify", email, error: "Enter the code from the email." };
      const { data: verified, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
      if (error) return { mode: "code-verify", email, error: "That code is wrong or has expired." };
      return landing(verified.user?.id, next);
    }

    case "resend": {
      const kind = prev.mode;
      if (kind === "confirm") await supabase.auth.resend({ type: "signup", email });
      else if (kind === "reset") await supabase.auth.resetPasswordForEmail(email);
      else await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      return { mode: kind, email, notice: "Sent a new code." };
    }
  }
  return prev;
}
