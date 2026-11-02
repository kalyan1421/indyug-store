import type { NextRequest } from "next/server";
import { addressFromOsm, nearHyderabad, validPin } from "@/lib/geo";
import { LIMITS, withinLimit } from "@/lib/rate-limit";

// Reverse geocoding for "Use my current location" at checkout. Goes through our server so the shopper's
// browser talks only to INDYUG, and we can follow OpenStreetMap's Nominatim policy (identify the app, low volume).
// https://operations.osmfoundation.org/policies/nominatim/
const ENDPOINT = process.env.GEOCODER_URL ?? "https://nominatim.openstreetmap.org/reverse";

export async function GET(request: NextRequest) {
  if (!(await withinLimit("geocode", LIMITS.geocode)))
    return Response.json({ error: "Too many lookups. Try again in a few minutes." }, { status: 429, headers: { "Retry-After": "600" } });

  const pin = validPin(request.nextUrl.searchParams.get("lat"), request.nextUrl.searchParams.get("lng"));
  if (!pin) return Response.json({ error: "Location must be in India." }, { status: 400 });

  const url = `${ENDPOINT}?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${pin.lat}&lon=${pin.lng}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "INDYUG store (indyugoils.com; +919121375668)", Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { address?: Record<string, string> };
    return Response.json(
      { ...addressFromOsm(data.address ?? {}), pin, nearHyderabad: nearHyderabad(pin) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    // The pin itself is still useful to the delivery person even if the street lookup fails.
    return Response.json({ address: "", pincode: null, area: null, pin, nearHyderabad: nearHyderabad(pin), lookupFailed: true });
  }
}
