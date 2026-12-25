import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { connection } from "next/server";
import { serviceClient } from "./supabase/server";

type Limit = { max: number; windowSeconds: number };

/** Per-visitor key: a hash of the client IP, so the limiter never stores a raw address. */
export async function visitorKey(): Promise<string> {
  await connection(); // per-request data: never part of a prerender
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

/**
 * True while `bucket` is within its limit for this visitor. Counts in Supabase (rate_limit_hit), so the limit
 * holds across serverless instances. If the store is unreachable it lets the request through: a limiter outage
 * must not stop customers ordering.
 */
export async function withinLimit(bucket: string, { max, windowSeconds }: Limit): Promise<boolean> {
  const key = await visitorKey(); // outside the try: Next signals "this is per-request" by rejecting here during prerender
  const db = serviceClient();
  if (!db) return true;
  try {
    const { data, error } = await db.rpc("rate_limit_hit", { p_key: `${bucket}:${key}`, p_max: max, p_window_seconds: windowSeconds });
    if (error) throw error;
    return data !== false;
  } catch (e) {
    console.error("rate limit check failed", e);
    return true;
  }
}

export const LIMITS = {
  order: { max: 10, windowSeconds: 3600 },
  pending: { max: 20, windowSeconds: 3600 }, // pay later / switch to cash on delivery
  lead: { max: 5, windowSeconds: 3600 },
  review: { max: 5, windowSeconds: 3600 },
  geocode: { max: 30, windowSeconds: 600 },
  coupon: { max: 20, windowSeconds: 600 },
} satisfies Record<string, Limit>;
