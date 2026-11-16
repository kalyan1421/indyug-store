import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { CATALOG_TAG } from "@/lib/catalog";

// Called by the API service (Render) after it records a payment, so stock on the storefront refreshes.
// Server to server only: it needs the shared secret in INTERNAL_API_SECRET (same value on the API service).
// Only the catalogue tag can be refreshed, whatever the caller asks for.

function secretMatches(received: string | null): boolean {
  const expected = process.env.INTERNAL_API_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!secretMatches(req.headers.get("x-internal-secret"))) return Response.json({ error: "forbidden" }, { status: 403 });
  revalidateTag(CATALOG_TAG, "max");
  return Response.json({ ok: true });
}
