"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useHref, useLang } from "@/components/LangProvider";
import { pages } from "@/i18n/pages";
import { fmtDate } from "@/lib/format";
import type { Batch } from "@/lib/types";

type Row = Batch & { name: string; nameTe: string; tint: string };

const readHash = () => decodeURIComponent(location.hash.slice(1));
function subscribeHash(cb: () => void) {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
}

export function TraceLookup({ rows }: { rows: Row[] }) {
  const lang = useLang();
  const href = useHref();
  const t = pages[lang].trace;
  // Product pages link to /trace#CODE; that code is looked up until the shopper types another.
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const [typed, setCode] = useState<string | null>(null);
  const [submitted, setQuery] = useState<string | null>(null);
  const code = typed ?? hash;
  const query = submitted ?? (hash || null);

  const hit = query ? rows.find((r) => r.code.toUpperCase() === query.trim().toUpperCase()) : null;
  return (
    <>
      <form
        className="checker"
        style={{ maxWidth: 520, margin: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(code);
        }}
      >
        <label className="sr-only" htmlFor="tc">
          {t.codeLabel}
        </label>
        <input id="tc" placeholder={t.codeHint} autoCapitalize="characters" required value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-primary" type="submit">
          {t.button}
        </button>
      </form>
      <div aria-live="polite">
        {query &&
          (hit ? (
            <div className="trace-card" style={{ borderLeft: `5px solid ${hit.tint}` }}>
              <span className="eyebrow">{t.batch(hit.code)}</span>
              <h2 style={{ fontSize: 30 }}>
                {lang === "te" && hit.nameTe ? <span lang="te">{hit.nameTe}</span> : hit.name}
              </h2>
              {lang === "te" && hit.nameTe && <p className="muted">{hit.name}</p>}
              <p>
                {t.pressedOn} <b>{fmtDate(hit.pressedOn, lang)}</b> {t.pressedAt}
              </p>
              {hit.litres && <p className="muted">{t.litres(hit.litres)}</p>}
              <Link className="link-arrow" href={href(`/oils/${hit.slug}`)}>
                {t.order}
              </Link>
            </div>
          ) : (
            <p className="notice err">{t.notFound(query)}</p>
          ))}
      </div>
    </>
  );
}
