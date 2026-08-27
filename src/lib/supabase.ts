/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Prefer the service-role key when present (RLS bypass, tighter public grants).
// Falls back to the anon key, which the lf_* policies allow because every
// authorization decision is made in the Next.js server layer.
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Deliberately loosely typed: the schema lives in SQL migrations rather than
 * generated types, so rows come back as `any` and each page narrows what it
 * uses. Run `supabase gen types` and swap the generic here to tighten it.
 */
export const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
}) as SupabaseClient<any, "public", any>;
