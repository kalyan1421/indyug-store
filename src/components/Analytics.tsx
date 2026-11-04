"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { GA_ID, loadGa, readConsent, resetConsent, setConsent, subscribeConsent, trackPageView } from "@/lib/analytics";
import { useHref, useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

/** Consent banner + GA loader for the shop. Renders nothing when GA isn't configured. */
export function Analytics() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "denied" as const);
  const t = common[useLang()];
  const h = useHref();
  const pathname = usePathname();
  useEffect(() => {
    if (consent === "granted") loadGa();
  }, [consent]);
  useEffect(() => {
    if (consent === "granted") trackPageView(); // after the route renders, so document.title is the new page's
  }, [consent, pathname]);
  if (!GA_ID || consent !== null) return null;
  return (
    <div className="consent" role="dialog" aria-live="polite" aria-label={t.consentLabel}>
      <p>
        {t.consent} <Link href={h("/policies#privacy")}>{t.privacy}</Link>
      </p>
      <div className="consent-actions">
        <button className="btn btn-ghost" type="button" onClick={() => setConsent("denied")}>
          {t.noThanks}
        </button>
        <button className="btn btn-primary" type="button" onClick={() => setConsent("granted")}>
          {t.allow}
        </button>
      </div>
    </div>
  );
}

export function CookieSettingsLink() {
  const t = common[useLang()];
  if (!GA_ID) return null;
  return (
    <button className="link-btn" type="button" onClick={resetConsent} style={{ color: "inherit" }}>
      {t.cookies}
    </button>
  );
}
