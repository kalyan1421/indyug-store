import type { Locale } from "./i18n";
import type { PackSize, StoreSettings } from "./types";

/**
 * Every pack size, in shop order. `amount` is in `unit` (L, kg or pieces) for the "₹/L" style price;
 * `litres` is what the pack counts towards free delivery by volume (a kg counts like a litre, pieces don't).
 */
export const PACK_SIZES: Record<PackSize, { label: string; unit: "L" | "kg" | "pc"; amount: number; litres: number }> = {
  "50ml": { label: "50 ml", unit: "L", amount: 0.05, litres: 0.05 },
  "200ml": { label: "200 ml", unit: "L", amount: 0.2, litres: 0.2 },
  "500ml": { label: "500 ml", unit: "L", amount: 0.5, litres: 0.5 },
  "1l": { label: "1 L", unit: "L", amount: 1, litres: 1 },
  "5l": { label: "5 L", unit: "L", amount: 5, litres: 5 },
  "15l": { label: "15 L", unit: "L", amount: 15, litres: 15 },
  "100g": { label: "100 g", unit: "kg", amount: 0.1, litres: 0.1 },
  "250g": { label: "250 g", unit: "kg", amount: 0.25, litres: 0.25 },
  "500g": { label: "500 g", unit: "kg", amount: 0.5, litres: 0.5 },
  "1kg": { label: "1 kg", unit: "kg", amount: 1, litres: 1 },
  "2kg": { label: "2 kg", unit: "kg", amount: 2, litres: 2 },
  "5kg": { label: "5 kg", unit: "kg", amount: 5, litres: 5 },
  "1pc": { label: "1 piece", unit: "pc", amount: 1, litres: 0 },
  "3pc": { label: "Pack of 3", unit: "pc", amount: 3, litres: 0 },
  "6pc": { label: "Pack of 6", unit: "pc", amount: 6, litres: 0 },
};

/** Size order for lists: as declared above. */
export const SIZE_ORDER = Object.keys(PACK_SIZES) as PackSize[];

/** Price per litre (or kg, or piece) in paise, for the "₹/L" comparison on pack tiles. */
export function perLitrePaise(pricePaise: number, size: PackSize): number {
  return Math.round(pricePaise / PACK_SIZES[size].amount);
}

/** "₹440/L", "₹320/kg" or "₹99/pc". */
export function perUnit(pricePaise: number, size: PackSize): string {
  return `${inr(perLitrePaise(pricePaise, size))}/${PACK_SIZES[size].unit}`;
}

/** 4 L, 4.5 L or 800 ml, for volume left to free delivery. */
export function litres(ml: number): string {
  return ml >= 1000 ? `${Math.round(ml / 100) / 10} L` : `${ml} ml`;
}

/** The free-delivery rule for copy: "5 L", or "5 L or ₹999" (Telugu "5 L లేదా ₹999") when the order-value rule is on. */
export function freeDeliveryRule(settings: StoreSettings, lang: Locale): string {
  const ml = litres(settings.freeDeliveryMinMl);
  if (settings.freeDeliveryOverPaise <= 0) return ml;
  return `${ml} ${lang === "te" ? "లేదా" : "or"} ${inr(settings.freeDeliveryOverPaise)}`;
}

const inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,805 style. Whole rupees for display; paise kept for maths. */
export function inr(paise: number): string {
  return inrFormat.format(Math.round(paise / 100));
}
