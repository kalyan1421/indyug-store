import "server-only";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Anonymous reads of public data (catalogue). Null when Supabase is not configured. */
export function publicClient() {
  return url && anonKey ? createClient(url, anonKey, noSession) : null;
}

/** Service role: bypasses RLS. Server-only, for orders, payments and coupon checks. */
export function serviceClient() {
  return url && serviceKey ? createClient(url, serviceKey, noSession) : null;
}
