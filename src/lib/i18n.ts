// Languages. Every store page lives under app/[lang]: English at the plain URL (/shop, proxy.ts rewrites it to
// /en/shop) and Telugu under /te (/te/shop). Text lives in src/i18n/<area>.ts, English and Telugu side by side,
// the Telugu typed against the English so no key can go missing. Telugu is a draft awaiting native review.
// Server components get `lang` from the route params through langOf() (or as a prop); client components call useLang().

import { notFound } from "next/navigation";

export const LOCALES = ["en", "te"] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (v: unknown): v is Locale => v === "en" || v === "te";

/** The page language from route params; anything else is a 404. Dotted paths (/favicon.ico) skip proxy.ts and
 *  arrive as a [lang], and layouts, pages and metadata render in parallel, so each one checks for itself. */
export async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

/** "/shop" in this language: "/shop" for English, "/te/shop" for Telugu. Leaves other links alone. */
export function localize(href: string, lang: Locale): string {
  if (lang === "en" || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/te/") || href === "/te") return href;
  if (/^\/(admin|api|auth)(\/|$)/.test(href) || /\.[a-z0-9]+($|\?)/i.test(href.split("#")[0])) return href;
  return href === "/" ? "/te" : `/te${href}`;
}

/** The same page in the other language: /te/oils/x <-> /oils/x. */
export function switchPath(path: string, to: Locale): string {
  const plain = path === "/te" ? "/" : path.startsWith("/te/") ? path.slice(3) : path;
  return localize(plain, to);
}

/** BCP 47 tag for <html lang>, dates and Intl. */
export const LANG_TAG: Record<Locale, string> = { en: "en-IN", te: "te-IN" };

/** Metadata `alternates` for a page: its canonical URL in this language, both language versions, and English as
 *  the default for everyone else (x-default). */
export function alternates(path: string, lang: Locale) {
  return { canonical: localize(path, lang), languages: { "en-IN": path, "te-IN": localize(path, "te"), "x-default": path } };
}
