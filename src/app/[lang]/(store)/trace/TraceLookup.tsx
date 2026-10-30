"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { fmtDate } from "@/lib/format";
import type { Batch } from "@/lib/types";

type Row = Batch & { name: string; tint: string };

const readHash = () => decodeURIComponent(location.hash.slice(1));
function subscribeHash(cb: () => void) {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
}

export function TraceLookup({ rows }: { rows: Row[] }) {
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
          Batch code
        </label>
        <input id="tc" placeholder="e.g. GN-2610-A" autoCapitalize="characters" required value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-primary" type="submit">
          Trace
        </button>
      </form>
      <div aria-live="polite">
        {query &&
          (hit ? (
            <div className="trace-card" style={{ borderLeft: `5px solid ${hit.tint}` }}>
              <span className="eyebrow">Batch {hit.code}</span>
              <h2 style={{ fontSize: 30 }}>{hit.name}</h2>
              <p>
                Pressed on <b>{fmtDate(hit.pressedOn)}</b> at our unit in Bairamalguda, L.B. Nagar.
              </p>
              {hit.litres && <p className="muted">{hit.litres} L pressed in this batch.</p>}
              <Link className="link-arrow" href={`/oils/${hit.slug}`}>
                Order this oil
              </Link>
            </div>
          ) : (
            <p className="notice err">
              We couldn&apos;t find batch &ldquo;{query}&rdquo;. Check the code on the label, or WhatsApp us a photo of it.
            </p>
          ))}
      </div>
    </>
  );
}
