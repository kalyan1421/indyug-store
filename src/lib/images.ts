import type { PackSize, Product } from "./types";

/** Studio shot for a pack size; falls back to the 1 L shot. Small = the -sm thumbnail. */
export function packImage(product: Product, size: PackSize, small = false): string {
  const v = product.variants.find((x) => x.size === size) ?? product.variants[0];
  const src = v?.image ?? `/products/${product.slug}.webp`;
  // Built-in shots have a -sm thumbnail; photos uploaded in the admin (Supabase URLs) are resized by next/image.
  return small && src.startsWith("/") ? src.replace(/\.webp$/, "-sm.webp") : src;
}

/**
 * The pack cut out of its white studio background (public/products/hero, scripts/make_cutouts.py), so it can stand
 * over the label colour on the product page. Null for the 5 L tubs (white plastic on white) and admin uploads.
 */
export function heroCutout(product: Product, size: PackSize): string | null {
  const src = packImage(product, size);
  return /^\/products\/[^/]+\.webp$/.test(src) && !src.includes("-5l") ? src.replace("/products/", "/products/hero/") : null;
}

export function defaultSize(product: Product): PackSize {
  return product.variants.some((v) => v.size === "1l") ? "1l" : product.variants[product.variants.length - 1].size;
}

export function imageNote(product: Product, size: PackSize): string {
  const v = product.variants.find((x) => x.size === size);
  if (size === "15l") return "Tin design concept in the INDYUG style; the printed tin may differ.";
  if (v?.imageIsConcept) return "Label design concept in the INDYUG style; the printed label may differ.";
  if (size === "5l") return "Studio image made from the real INDYUG 5 L tub.";
  return "Studio image made from the real INDYUG label.";
}
