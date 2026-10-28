import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const authEnabled = Boolean(url && anonKey);

/**
 * Per-request client acting as the signed-in customer (RLS applies). Reads the session from cookies;
 * src/proxy.ts keeps the session fresh. Null when Supabase isn't configured.
 */
export async function authClient() {
  if (!url || !anonKey) return null;
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components can't set cookies; the proxy refreshes them instead.
        }
      },
    },
  });
}

export type SessionUser = { id: string; email: string | null; phone: string | null; name: string | null };

/** The verified user for this request, or null. Uses getClaims (JWT checked), never the raw cookie. */
export async function currentUser(): Promise<SessionUser | null> {
  await connection(); // never prerendered: depends on the request's cookies and the current time
  const db = await authClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  const meta = (c.user_metadata ?? {}) as Record<string, string>;
  return {
    id: c.sub,
    email: (c.email as string) || null,
    phone: c.phone ? `+${String(c.phone).replace(/^\+/, "")}` : null,
    name: meta.full_name || meta.name || null,
  };
}
