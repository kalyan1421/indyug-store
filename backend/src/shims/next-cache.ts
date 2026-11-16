/**
 * Stand-in for next/cache. The storefront's catalogue cache lives on the storefront (Vercel), not here, so
 * "revalidate" becomes a signed call to the storefront's /api/internal/revalidate. Fire and forget: a failed
 * refresh only means stock shows up a little late; it must never fail a payment webhook.
 */
export function revalidateTag(tag: string, _profile?: unknown): void {
  const base = process.env.FRONTEND_URL;
  const secret = process.env.INTERNAL_API_SECRET;
  if (!base || !secret) {
    console.warn("[revalidate] FRONTEND_URL or INTERNAL_API_SECRET is not set; the storefront cache was not refreshed");
    return;
  }
  void fetch(new URL("/api/internal/revalidate", base), {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-secret": secret },
    body: JSON.stringify({ tag }),
    signal: AbortSignal.timeout(8000),
  })
    .then((res) => {
      if (!res.ok) console.warn("[revalidate] storefront answered", res.status);
    })
    .catch((e) => console.warn("[revalidate] storefront call failed", e));
}

export function cacheTag(): void {}
export function cacheLife(): void {}
