import type { Locale } from "./i18n";
import type { PackSize, Product } from "./types";

/** Studio shot for a pack size; falls back to the 1 L shot. Small = the -sm thumbnail. */
// Oils with studio shots in public/products. One added in the admin without a photo yet shows another pack's
// photo, or a plain branded bottle, instead of a broken image.
const BUILT_IN = new Set(["groundnut-oil", "sesame-oil", "safflower-oil", "mustard-oil", "coconut-oil", "niger-oil", "flaxseed-oil", "kalonji-oil", "badam-oil", "castor-oil"]);

export function packImage(product: Product, size: PackSize, small = false): string {
  const v = product.variants.find((x) => x.size === size) ?? product.variants[0];
  const src =
    v?.image ?? product.variants.find((x) => x.image)?.image ?? (BUILT_IN.has(product.slug) ? `/products/${product.slug}.webp` : "/products/placeholder.webp");
  // Built-in shots have a -sm thumbnail; photos uploaded in the admin (Supabase URLs) are resized by next/image.
  return small && src.startsWith("/") ? src.replace(/\.webp$/, "-sm.webp") : src;
}

/**
 * The pack cut out of its white studio background (public/products/hero, scripts/make_cutouts.py), so it can stand
 * on the tinted tiles of the basket and checkout. Null for the 5 L tubs (white plastic on white) and admin uploads.
 */
export function heroCutout(product: Product, size: PackSize): string | null {
  const src = packImage(product, size);
  return /^\/products\/[^/]+\.webp$/.test(src) && !src.includes("-5l") && !src.includes("placeholder") ? src.replace("/products/", "/products/hero/") : null;
}

/**
 * The pack on a clear square, centred, for the product page's arch (public/products/pack, scripts/make_packs.py).
 * The 5 L tubs are on plain white instead and need multiplying into what is behind. Null for admin uploads.
 */
export function packCutout(product: Product, size: PackSize): string | null {
  const src = packImage(product, size);
  return /^\/products\/[^/]+\.webp$/.test(src) && !src.includes("placeholder") ? src.replace("/products/", "/products/pack/") : null;
}

export function defaultSize(product: Product): PackSize {
  if (!product.variants.length) return "1l"; // not on sale yet ("Coming soon" card)
  return product.variants.some((v) => v.size === "1l") ? "1l" : product.variants[product.variants.length - 1].size;
}

const NOTES = {
  en: {
    tin: "Tin design concept in the INDYUG style; the printed tin may differ.",
    concept: "Label design concept in the INDYUG style; the printed label may differ.",
    tub: "Studio image made from the real INDYUG 5 L tub.",
    label: "Studio image made from the real INDYUG label.",
    soon: "Photo coming soon.",
  },
  // Telugu is a draft awaiting native review.
  te: {
    tin: "INDYUG శైలిలో డబ్బా డిజైన్ కాన్సెప్ట్; ముద్రించిన డబ్బా కొంచెం వేరుగా ఉండవచ్చు.",
    concept: "INDYUG శైలిలో లేబుల్ డిజైన్ కాన్సెప్ట్; ముద్రించిన లేబుల్ కొంచెం వేరుగా ఉండవచ్చు.",
    tub: "అసలైన INDYUG 5 L డబ్బా నుంచి తీసిన స్టూడియో చిత్రం.",
    label: "అసలైన INDYUG లేబుల్ నుంచి తీసిన స్టూడియో చిత్రం.",
    soon: "ఫోటో త్వరలో.",
  },
};

export function imageNote(product: Product, size: PackSize, lang: Locale = "en"): string {
  const v = product.variants.find((x) => x.size === size);
  const n = NOTES[lang];
  if (packImage(product, size).includes("placeholder")) return n.soon;
  if (size === "15l") return n.tin;
  if (v?.imageIsConcept) return n.concept;
  if (size === "5l") return n.tub;
  return n.label;
}
