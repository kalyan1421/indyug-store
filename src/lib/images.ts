import type { Locale } from "./i18n";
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

const NOTES = {
  en: {
    tin: "Tin design concept in the INDYUG style; the printed tin may differ.",
    concept: "Label design concept in the INDYUG style; the printed label may differ.",
    tub: "Studio image made from the real INDYUG 5 L tub.",
    label: "Studio image made from the real INDYUG label.",
  },
  // Telugu is a draft awaiting native review.
  te: {
    tin: "INDYUG శైలిలో డబ్బా డిజైన్ కాన్సెప్ట్; ముద్రించిన డబ్బా కొంచెం వేరుగా ఉండవచ్చు.",
    concept: "INDYUG శైలిలో లేబుల్ డిజైన్ కాన్సెప్ట్; ముద్రించిన లేబుల్ కొంచెం వేరుగా ఉండవచ్చు.",
    tub: "అసలైన INDYUG 5 L డబ్బా నుంచి తీసిన స్టూడియో చిత్రం.",
    label: "అసలైన INDYUG లేబుల్ నుంచి తీసిన స్టూడియో చిత్రం.",
  },
};

export function imageNote(product: Product, size: PackSize, lang: Locale = "en"): string {
  const v = product.variants.find((x) => x.size === size);
  const n = NOTES[lang];
  if (size === "15l") return n.tin;
  if (v?.imageIsConcept) return n.concept;
  if (size === "5l") return n.tub;
  return n.label;
}
