import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/env";

let client: SupabaseClient | null = null;

/**
 * Server-only database client using the secret key. It bypasses row level
 * security, so every caller that acts for a person must check that person's
 * role first (see requireAdmin). Never import this into a client component.
 */
export function db(): SupabaseClient {
  if (client) return client;
  const { url, secretKey } = supabaseEnv();
  if (!url || !secretKey) {
    throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.");
  }
  client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
