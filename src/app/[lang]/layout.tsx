import { notFound } from "next/navigation";
import { LangProvider } from "@/components/LangProvider";
import { isLocale, LANG_TAG, LOCALES } from "@/lib/i18n";

// The language segment: /shop is served from /en/shop (proxy.ts), /te/shop from here directly.
// The wrapper carries the page language for screen readers and fonts; the root <html> stays en-IN for the admin.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <div lang={LANG_TAG[lang]} style={{ display: "contents" }}>
      <LangProvider lang={lang}>{children}</LangProvider>
    </div>
  );
}
