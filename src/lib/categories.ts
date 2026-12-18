// Shop category filters, shared by the home range and the shop grid. "all" is not a category.
import type { Locale } from "./i18n";
import { PACK_SIZES } from "./sizes";
import type { Category, Product } from "./types";

/** Built-in shop tabs that are not admin categories: every oil, and everything sold by weight or by the piece. */
export const OILS = "oils";
export const OTHER = "other";

/** An oil is sold in ml/L packs. A product with no packs yet ("Coming soon") is one of our oils. */
/** Has at least one pack for sale: products with none have no page (404), so they stay out of menus and lists. */
export const isOnSale = (p: Product) => p.variants.length > 0;
export const isOil = (p: Product) => p.variants.every((v) => PACK_SIZES[v.size]?.unit === "L");

export const inCategory = (p: Product, slug: string) =>
  slug === "all" || (slug === OILS ? isOil(p) : slug === OTHER ? !isOil(p) : p.categories.includes(slug));

export const categoryName = (c: Category, lang: Locale) => (lang === "te" && c.nameTe) || c.name;
