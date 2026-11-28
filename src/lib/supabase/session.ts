import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Auth client bound to the request's cookies, using the publishable key.
 * Used only for staff sign-in and reading who is signed in.
 */
export async function sessionClient() {
  const { url, publishableKey } = supabaseEnv();
  if (!url || !publishableKey) throw new Error("Supabase is not configured.");
  const cookieStore = await cookies();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session on every admin request instead.
        }
      },
    },
  });
}
