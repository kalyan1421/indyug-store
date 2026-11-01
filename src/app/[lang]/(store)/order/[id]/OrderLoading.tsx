"use client";

import { useLang } from "@/components/LangProvider";
import { order } from "@/i18n/checkout";

// Suspense fallback for the order page. It reads the language from context instead of awaiting params,
// because params includes the order id, which is only known per request and would stop the shell prerendering.
export function OrderLoading() {
  const t = order[useLang()];
  return (
    <div className="wrap page-head">
      <p className="eyebrow">{t.loadingEyebrow}</p>
      <h1>{t.loading}</h1>
    </div>
  );
}
