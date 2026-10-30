"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useHref, useLang } from "@/components/LangProvider";
import { shop as dict } from "@/i18n/shop";
import { defaultSize } from "@/lib/images";
import { PACK_SIZES } from "@/lib/sizes";
import type { OilUse, PackSize, Product } from "@/lib/types";

type UseFilter = "all" | "cooking" | "care" | "specialty";
type Sort = "default" | "low" | "high" | "az";

const matchesUse = (u: OilUse, f: UseFilter) => f === "all" || u === f || (u === "both" && (f === "cooking" || f === "care"));

/** Filters and sorts server-rendered cards (passed in as children by slug) without re-rendering them. */
export function ShopGrid({ products, cards }: { products: Product[]; cards: Record<string, ReactNode> }) {
  const [use, setUse] = useState<UseFilter>("all");
  const [size, setSize] = useState<PackSize | null>(null);
  const [sort, setSort] = useState<Sort>("default");
  const lang = useLang();
  const href = useHref();
  const t = dict[lang];

  const price = (p: Product) => p.variants.find((v) => v.size === defaultSize(p))!.pricePaise;
  let shown = products.filter((p) => matchesUse(p.use, use) && (!size || p.variants.some((v) => v.size === size)));
  if (sort === "low") shown = [...shown].sort((a, b) => price(a) - price(b));
  if (sort === "high") shown = [...shown].sort((a, b) => price(b) - price(a));
  if (sort === "az") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name)); // English A–Z either way, as the option says

  const clear = () => {
    setUse("all");
    setSize(null);
  };

  return (
    <div className="wrap shop-layout">
      <aside className="filters" aria-label={t.filters}>
        <div>
          <h2>{t.use}</h2>
          <div className="filter-pills">
            {(["all", "cooking", "care", "specialty"] as const).map((k) => (
              <button key={k} className="pill" type="button" aria-pressed={use === k} onClick={() => setUse(k)}>
                {t.uses[k]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2>{t.packSize}</h2>
          <div className="filter-pills">
            {(Object.keys(PACK_SIZES) as PackSize[]).map((k) => (
              <button key={k} className="pill" type="button" aria-pressed={size === k} onClick={() => setSize(size === k ? null : k)}>
                {PACK_SIZES[k].label}
              </button>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <b>{t.unsure}</b>
          <p className="muted" style={{ fontSize: 15 }}>
            {t.unsureText}
          </p>
          <Link className="link-arrow" href={href("/guide")}>
            {t.guide}
          </Link>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="result-bar">
          <p aria-live="polite">
            {t.showing(shown.length)}
          </p>
          <label className="sr-only" htmlFor="sort">
            {t.sort}
          </label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {(["default", "low", "high", "az"] as const).map((k) => (
              <option key={k} value={k}>
                {t.sorts[k]}
              </option>
            ))}
          </select>
        </div>
        {shown.length ? (
          <div className="oil-grid">{shown.map((p) => <div key={p.slug} style={{ display: "contents" }}>{cards[p.slug]}</div>)}</div>
        ) : (
          <div className="empty">
            <b>{t.empty}</b>
            <p className="muted">{t.emptyText}</p>
            <button className="btn btn-ghost" type="button" onClick={clear}>
              {t.clear}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
