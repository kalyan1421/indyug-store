"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <section className="adm-card" style={{ maxWidth: 560 }}>
      <h1>This page hit a problem.</h1>
      <p>It has been reported. Try again; if it repeats, note what you clicked and tell Akvega.</p>
      {error.digest && <p className="adm-muted">Reference: {error.digest}</p>}
      <button className="btn btn-primary adm-btn" type="button" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
