import type { PackSize } from "./types";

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

const inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,805 style. Whole rupees for display; paise kept for maths. */
export function inr(paise: number): string {
  return inrFormat.format(Math.round(paise / 100));
}
