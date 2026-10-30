"use client";

// Hands the page's language to client components (the [lang] layout sets it from the URL).

import { createContext, useContext, type ReactNode } from "react";
import { localize, type Locale } from "@/lib/i18n";

const Ctx = createContext<Locale>("en");

export function LangProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** localize() bound to the current language, for hrefs in client components. */
export function useHref() {
  const lang = useLang();
  return (href: string) => localize(href, lang);
}
