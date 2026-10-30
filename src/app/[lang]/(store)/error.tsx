"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <div className="wrap page-head" style={{ minHeight: "50vh" }}>
      <p className="eyebrow">Something went wrong</p>
      <h1>This page didn&apos;t load.</h1>
      <p className="lede">Try again, or WhatsApp us and we&apos;ll take your order directly.</p>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button className="btn btn-primary" type="button" onClick={reset}>
          Try again
        </button>
        <a className="btn btn-wa" href={waLink(SITE.whatsapp)} rel="noopener">
          WhatsApp us
        </a>
        <Link className="btn btn-ghost" href="/">
          Home
        </Link>
      </p>
    </div>
  );
}
