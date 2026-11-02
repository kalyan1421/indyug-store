import type { Locale } from "./i18n";
import type { PackSize, StoreSettings } from "./types";

export const PACK_SIZES: Record<PackSize, { label: string; litres: number }> = {
  "50ml": { label: "50 ml", litres: 0.05 },
  "200ml": { label: "200 ml", litres: 0.2 },
  "500ml": { label: "500 ml", litres: 0.5 },
  "1l": { label: "1 L", litres: 1 },
  "5l": { label: "5 L", litres: 5 },
  "15l": { label: "15 L", litres: 15 },
};

/** Price per litre in paise, for the "₹/L" comparison on pack tiles. */
export function perLitrePaise(pricePaise: number, size: PackSize): number {
  return Math.round(pricePaise / PACK_SIZES[size].litres);
}

/** 4 L, 4.5 L or 800 ml, for volume left to free delivery. */
export function litres(ml: number): string {
  return ml >= 1000 ? `${Math.round(ml / 100) / 10} L` : `${ml} ml`;
}

/** The free-delivery rule for copy: "5 L or ₹999" (Telugu "5 L లేదా ₹999"), whichever comes first. */
export function freeDeliveryRule(settings: StoreSettings, lang: Locale): string {
  return `${litres(settings.freeDeliveryMinMl)} ${lang === "te" ? "లేదా" : "or"} ${inr(settings.freeDeliveryOverPaise)}`;
}

const inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,805 style. Whole rupees for display; paise kept for maths. */
export function inr(paise: number): string {
  return inrFormat.format(Math.round(paise / 100));
}
