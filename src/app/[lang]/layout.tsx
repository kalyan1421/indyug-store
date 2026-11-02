import { LangProvider } from "@/components/LangProvider";
import { LANG_TAG, langOf, LOCALES } from "@/lib/i18n";

// The language segment: /shop is served from /en/shop (proxy.ts), /te/shop from here directly.
// The wrapper carries the page language for screen readers and fonts; the root <html> stays en-IN for the admin.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Blocking navigation (Next.js "instant" opt-out): every store page reads its language from the URL. Streaming it
// behind Suspense instead would send a 200 before notFound() runs, turning bad URLs into soft 404s.
export const instant = false;

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = await langOf(params);
  return (
    <div lang={LANG_TAG[lang]} style={{ display: "contents" }}>
      <LangProvider lang={lang}>{children}</LangProvider>
    </div>
  );
}
