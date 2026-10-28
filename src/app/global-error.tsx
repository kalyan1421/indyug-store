"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Last-resort error page (the root layout itself failed). Plain HTML: the design system may not have loaded.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, background: "#f4f5f0", color: "#2b2626" }}>
        <h1>Something went wrong.</h1>
        <p>Please refresh the page. If it keeps happening, WhatsApp us on 91213 75668 and we&apos;ll take your order.</p>
        <p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload is the point after a root crash */}
          <a href="/">Go to the home page</a>
        </p>
      </body>
    </html>
  );
}
