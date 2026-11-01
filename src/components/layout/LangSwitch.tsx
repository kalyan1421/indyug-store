"use client";

// English / Telugu switch: the same page in the other language (/oils/x <-> /te/oils/x), keeping any query. The current language is marked; picking one stores it in the `lang` cookie for a year, and proxy.ts sends
// someone who chose Telugu from / to /te on their next visit.

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useLang } from "@/components/LangProvider";
import { switchPath, type Locale } from "@/lib/i18n";

const remember = (lang: Locale) => {
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
};

function Switch({ path, query = "", onPick, tabIndex }: { path: string; query?: string; onPick?: () => void; tabIndex?: number }) {
  const lang = useLang();
  const to = (l: Locale) => switchPath(path, l) + (query ? `?${query}` : "");
  return (
    <div className="lang-switch" role="group" aria-label="Language">
      <Link href={to("en")} lang="en" hrefLang="en" aria-current={lang === "en" ? "true" : undefined} onClick={() => (remember("en"), onPick?.())} tabIndex={tabIndex}>
        EN
      </Link>
      <Link href={to("te")} lang="te" hrefLang="te" aria-current={lang === "te" ? "true" : undefined} onClick={() => (remember("te"), onPick?.())} tabIndex={tabIndex}>
        తెలుగు
      </Link>
    </div>
  );
}

function Current(props: { onPick?: () => void; tabIndex?: number }) {
  return <Switch path={usePathname()} query={useSearchParams().toString()} {...props} />;
}

/** Reading the URL has to sit inside Suspense; until then the switch points at the home pages. */
export function LangSwitch(props: { onPick?: () => void; tabIndex?: number }) {
  return (
    <Suspense fallback={<Switch path="/" {...props} />}>
      <Current {...props} />
    </Suspense>
  );
}
