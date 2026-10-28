"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { GA_ID, loadGa, readConsent, resetConsent, setConsent, subscribeConsent } from "@/lib/analytics";

/** Consent banner + GA loader for the shop. Renders nothing when GA isn't configured. */
export function Analytics() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "denied" as const);
  useEffect(() => {
    if (consent === "granted") loadGa();
  }, [consent]);
  if (!GA_ID || consent !== null) return null;
  return (
    <div className="consent" role="dialog" aria-live="polite" aria-label="Cookie choice">
      <p>
        We&apos;d like to count visits with Google Analytics to improve the shop. No ads, and we never share your name, number or address.{" "}
        <Link href="/policies#privacy">Privacy</Link>
      </p>
      <div className="consent-actions">
        <button className="btn btn-ghost" type="button" onClick={() => setConsent("denied")}>
          No thanks
        </button>
        <button className="btn btn-primary" type="button" onClick={() => setConsent("granted")}>
          Allow
        </button>
      </div>
    </div>
  );
}

export function CookieSettingsLink() {
  if (!GA_ID) return null;
  return (
    <button className="link-btn" type="button" onClick={resetConsent} style={{ color: "inherit" }}>
      Cookie settings
    </button>
  );
}
