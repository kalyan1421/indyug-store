"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PhoneOtp } from "@/components/auth/PhoneOtp";
import { useHref, useLang } from "@/components/LangProvider";
import { login } from "@/i18n/account";
import { track } from "@/lib/analytics";
import { safeNext } from "@/lib/format";
import { browserClient } from "@/lib/supabase/browser";
import { claimOrdersAction } from "../account/actions";

export function LoginPanel() {
  const router = useRouter();
  const t = login[useLang()];
  const href = useHref();
  const params = useSearchParams();
  // where to go after signing in, in this page's language (an English ?next=/checkout becomes /te/checkout here)
  const next = href(safeNext(params.get("next")));
  const db = browserClient();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState(params.get("error") ? t.googleFailed : null);

  if (!db)
    return (
      <div className="card" style={{ padding: 24, display: "grid", gap: 12 }}>
        <p className="notice">{t.notLive}</p>
        <Link className="btn btn-primary" href={href("/shop")}>
          {t.shopOils}
        </Link>
      </div>
    );

  async function google() {
    setGoogleBusy(true);
    const { error } = await db!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setGoogleBusy(false);
      setError(t.googleStartFailed);
    }
  }

  return (
    <div className="card" style={{ padding: 24, display: "grid", gap: 20, maxWidth: 520 }}>
      <button className="btn btn-ghost btn-block" type="button" onClick={google} disabled={googleBusy}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.3-4.7 3.3-8Z" />
          <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
        </svg>
        {googleBusy ? t.openingGoogle : t.google}
      </button>
      <div className="or" aria-hidden="true">
        {t.orMobile}
      </div>
      <PhoneOtp
        mode="signin"
        onVerified={async () => {
          track("login", { method: "phone" });
          await claimOrdersAction(); // past guest orders on this number appear in the account
          router.replace(next);
          router.refresh();
        }}
      />
      {error && (
        <p className="notice err" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <p className="muted" style={{ fontSize: 14, margin: 0 }}>
        {t.optionalBefore}
        <Link href={href("/checkout")}>{t.optionalLink}</Link>
        {t.optionalAfter}
      </p>
    </div>
  );
}
