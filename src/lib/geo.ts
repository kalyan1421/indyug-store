// Delivery location helpers: validate a pin, turn a reverse-geocoding result into an address,
// and build a directions link for the delivery person.

export type Pin = { lat: number; lng: number };

/** A pin inside India (the database enforces the same box). */
export function validPin(lat: unknown, lng: unknown): Pin | null {
  const a = Number(lat);
  const b = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (a < 6 || a > 37 || b < 68 || b > 98) return null;
  return { lat: Math.round(a * 1e6) / 1e6, lng: Math.round(b * 1e6) / 1e6 };
}

/** Rough box around greater Hyderabad, to warn when the pin is clearly elsewhere. */
export function nearHyderabad(p: Pin): boolean {
  return p.lat > 17.1 && p.lat < 17.7 && p.lng > 78.2 && p.lng < 78.8;
}

export function directionsUrl(p: Pin): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

type OsmAddress = Partial<
  Record<
    "house_number" | "house_name" | "building" | "road" | "neighbourhood" | "suburb" | "quarter" | "residential" | "city_district" | "city" | "town" | "village" | "postcode",
    string
  >
>;

/** Nominatim (OpenStreetMap) reverse result → the address field and pincode on our form. */
export function addressFromOsm(a: OsmAddress): { address: string; pincode: string | null; area: string | null } {
  const area = a.neighbourhood || a.suburb || a.quarter || a.residential || a.city_district || null;
  const parts = [a.house_number || a.house_name || a.building, a.road, area, a.city_district !== area ? a.city_district : null, a.city || a.town || a.village];
  // Drop administrative names ("Greater Hyderabad Municipal Corporation East Zone") that mean nothing at the door.
  const admin = /municipal corporation|\bzone\b|\bmandal\b|\bdistrict\b/i;
  const address = parts.filter((x, i) => x && parts.indexOf(x) === i && !admin.test(x)).join(", ");
  const pin = (a.postcode ?? "").replace(/\s/g, "");
  return { address, pincode: /^\d{6}$/.test(pin) ? pin : null, area };
}
