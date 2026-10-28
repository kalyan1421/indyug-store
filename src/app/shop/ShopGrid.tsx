"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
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

  const price = (p: Product) => p.variants.find((v) => v.size === defaultSize(p))!.pricePaise;
  let shown = products.filter((p) => matchesUse(p.use, use) && (!size || p.variants.some((v) => v.size === size)));
  if (sort === "low") shown = [...shown].sort((a, b) => price(a) - price(b));
  if (sort === "high") shown = [...shown].sort((a, b) => price(b) - price(a));
  if (sort === "az") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));

  const clear = () => {
    setUse("all");
    setSize(null);
  };

  return (
    <div className="wrap shop-layout">
      <aside className="filters" aria-label="Filters">
        <div>
          <h2>Use</h2>
          <div className="filter-pills">
            {(
              [
                ["all", "All"],
                ["cooking", "Cooking"],
                ["care", "Hair & skin"],
                ["specialty", "Specialty"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} className="pill" type="button" aria-pressed={use === k} onClick={() => setUse(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2>Pack size</h2>
          <div className="filter-pills">
            {(Object.keys(PACK_SIZES) as PackSize[]).map((k) => (
              <button key={k} className="pill" type="button" aria-pressed={size === k} onClick={() => setSize(size === k ? null : k)}>
                {PACK_SIZES[k].label}
              </button>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <b>Not sure which oil?</b>
          <p className="muted" style={{ fontSize: 15 }}>
            Start with groundnut for everyday cooking and sesame for pickles.
          </p>
          <Link className="link-arrow" href="/guide">
            Oil guide
          </Link>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="result-bar">
          <p aria-live="polite">
            Showing {shown.length} {shown.length === 1 ? "oil" : "oils"}
          </p>
          <label className="sr-only" htmlFor="sort">
            Sort
          </label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="default">Sort: Most bought</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="az">Name A–Z</option>
          </select>
        </div>
        {shown.length ? (
          <div className="oil-grid">{shown.map((p) => <div key={p.slug} style={{ display: "contents" }}>{cards[p.slug]}</div>)}</div>
        ) : (
          <div className="empty">
            <b>No oil comes in that pack size with this filter.</b>
            <p className="muted">Try another size, or clear the filters.</p>
            <button className="btn btn-ghost" type="button" onClick={clear}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
