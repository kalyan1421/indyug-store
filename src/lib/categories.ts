// Shop category filters, shared by the home range and the shop grid. "all" is not a category.
import type { Locale } from "./i18n";
import type { Category, Product } from "./types";

export const inCategory = (p: Product, slug: string) => slug === "all" || p.categories.includes(slug);

export const categoryName = (c: Category, lang: Locale) => (lang === "te" && c.nameTe) || c.name;
