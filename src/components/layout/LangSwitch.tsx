"use client";

// English / Telugu switch. The current language is marked; picking one stores it in the `lang` cookie for a
// year, and proxy.ts sends someone who chose Telugu from / to /te on their next visit. Only the home page is
// in Telugu so far, so the switch moves between / and /te.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

export const isTelugu = (path: string) => path === "/te" || path.startsWith("/te/");

const remember = (lang: "en" | "te") => {
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
};

function Switch({ te, onPick, tabIndex }: { te: boolean | null; onPick?: () => void; tabIndex?: number }) {
  return (
    <div className="lang-switch" role="group" aria-label="Language">
      <Link
        href="/"
        lang="en"
        hrefLang="en"
        aria-current={te === false ? "true" : undefined}
        onClick={() => (remember("en"), onPick?.())}
        tabIndex={tabIndex}
      >
        EN
      </Link>
      <Link
        href="/te"
        lang="te"
        hrefLang="te"
        aria-current={te ? "true" : undefined}
        onClick={() => (remember("te"), onPick?.())}
        tabIndex={tabIndex}
      >
        తెలుగు
      </Link>
    </div>
  );
}

function Current(props: { onPick?: () => void; tabIndex?: number }) {
  return <Switch te={isTelugu(usePathname())} {...props} />;
}

/** Reading the URL has to sit inside Suspense; until then neither language is marked. */
export function LangSwitch(props: { onPick?: () => void; tabIndex?: number }) {
  return (
    <Suspense fallback={<Switch te={null} {...props} />}>
      <Current {...props} />
    </Suspense>
  );
}
