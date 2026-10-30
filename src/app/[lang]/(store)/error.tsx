"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";
import { useHref, useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = common[useLang()];
  const h = useHref();
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <div className="wrap page-head" style={{ minHeight: "50vh" }}>
      <p className="eyebrow">{t.errEyebrow}</p>
      <h1>{t.errTitle}</h1>
      <p className="lede">{t.errLede}</p>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button className="btn btn-primary" type="button" onClick={reset}>
          {t.tryAgain}
        </button>
        <a className="btn btn-wa" href={waLink(SITE.whatsapp)} rel="noopener">
          {t.waUs}
        </a>
        <Link className="btn btn-ghost" href={h("/")}>
          {t.homeLink}
        </Link>
      </p>
    </div>
  );
}
