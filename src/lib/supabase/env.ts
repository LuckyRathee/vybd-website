/** Reads the Supabase settings from .env.local; see .env.example. */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  return { url, publishableKey, secretKey };
}

/** True when the database is configured; otherwise the shop falls back to the seed file. */
export function hasDatabase() {
  const { url, secretKey } = supabaseEnv();
  return Boolean(url && secretKey);
}
