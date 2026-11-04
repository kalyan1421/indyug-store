import { LangProvider } from "@/components/LangProvider";
import { fontVariables } from "@/lib/fonts";
import { isLocale, LANG_TAG, LOCALES } from "@/lib/i18n";
import { rootMetadata, rootViewport } from "@/lib/root-meta";
import "../globals.css";

// Root layout of the store, one per language, so <html lang> is te-IN on Telugu pages (search engines, screen
// readers and browser translation read it). /shop is served from /en/shop (proxy.ts), /te/shop from here directly.
// The admin has its own root layout (app/admin/layout.tsx); unmatched URLs get app/global-not-found.tsx.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Blocking navigation (Next.js "instant" opt-out): every store page reads its language from the URL. Streaming it
// behind Suspense instead would send a 200 before notFound() runs, turning bad URLs into soft 404s.
export const instant = false;

export const metadata = rootMetadata;
export const viewport = rootViewport;

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  // No notFound() here: a root layout can't fall back to a not-found page. A bad [lang] (e.g. /x.png, which skips
  // proxy.ts) is refused by langOf() in the store layout and pages, which render app/[lang]/not-found.tsx.
  const { lang: raw } = await params;
  const lang = isLocale(raw) ? raw : "en";
  return (
    // The store's splash gate adds a class to <html> before hydration
    <html lang={LANG_TAG[lang]} className={fontVariables} suppressHydrationWarning>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
