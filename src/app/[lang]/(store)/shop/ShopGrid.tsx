"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { shop as dict } from "@/i18n/shop";
import { defaultSize } from "@/lib/images";
import { PACK_SIZES, SIZE_ORDER } from "@/lib/sizes";
import { categoryName, inCategory, isOil, OILS, OTHER } from "@/lib/categories";
import type { Category, PackSize, Product } from "@/lib/types";

type Sort = "default" | "low" | "high" | "az";

const SORTS = ["default", "low", "high", "az"] as const;

/** Closes a popover on a click outside `ref` or on Escape (focus goes back to the trigger). */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      ref.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [ref, open, close]);
}

/** Filters and sorts server-rendered cards (passed in as children by slug) without re-rendering them. */
export function ShopGrid({ products, categories, cards }: { products: Product[]; categories: Category[]; cards: Record<string, ReactNode> }) {
  const [use, setUse] = useState("all");
  const [size, setSize] = useState<PackSize | null>(null);
  const [sort, setSort] = useState<Sort>("default");
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<"filters" | "sort" | null>(null);
  const lang = useLang();
  const t = dict[lang];
  // "Oils" and "Other products" tabs appear once the admin adds something that is not an oil
  const mixed = products.some(isOil) && products.some((p) => !isOil(p));
  const uses = ["all", ...(mixed ? [OILS, OTHER] : []), ...categories.filter((c) => products.some((p) => inCategory(p, c.slug))).map((c) => c.slug)];
  const catLabel = (slug: string) =>
    slug === "all" ? t.uses.all : slug === OILS ? t.uses.oils : slug === OTHER ? t.uses.other : categoryName(categories.find((c) => c.slug === slug)!, lang);
  const countIn = (slug: string) => products.filter((p) => inCategory(p, slug)).length;
  const ids = useId();

  const filtersRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const sortList = useRef<HTMLUListElement>(null);
  const shut = () => setPanel(null);
  useDismiss(filtersRef, panel === "filters", shut);
  useDismiss(sortRef, panel === "sort", shut);

  // Opening the sort list puts focus on the chosen option, so the arrow keys work straight away.
  useEffect(() => {
    if (panel === "sort") sortList.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [panel]);

  const price = (p: Product) => p.variants.find((v) => v.size === defaultSize(p))?.pricePaise ?? Number.MAX_SAFE_INTEGER; // "Coming soon" last
  let shown = products.filter((p) => {
    const q = query.trim().toLocaleLowerCase();
    const matchesSearch = !q || `${p.name} ${p.nameTe}`.toLocaleLowerCase().includes(q);
    return matchesSearch && inCategory(p, use) && (!size || p.variants.some((v) => v.size === size));
  });
  if (sort === "low") shown = [...shown].sort((a, b) => price(a) - price(b));
  if (sort === "high") shown = [...shown].sort((a, b) => price(b) - price(a));
  if (sort === "az") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name)); // English A–Z either way, as the option says

  const active = size ? 1 : 0; // the category is picked from the visible tabs, not the Filters panel
  const clear = () => {
    setUse("all");
    setSize(null);
    setQuery("");
  };

  function sortKeys(e: React.KeyboardEvent<HTMLUListElement>) {
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => (e.preventDefault(), items[(n + items.length) % items.length].focus());
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Tab") shut();
  }
  function pickSort(k: Sort) {
    setSort(k);
    shut();
    sortRef.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
  }

  return (
    <div className="wrap shop-layout">
      {/* the toolbar: search, a Filters popover and a Sort dropdown; it sticks under the header */}
      <div className="shop-bar">
        <label className="shop-search">
          <span className="sr-only">{t.search}</span>
          <Icon name="search" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} />
        </label>

        <div className="dd" ref={filtersRef}>
          <button
            type="button"
            className={`dd-btn${active ? " has" : ""}`}
            aria-expanded={panel === "filters"}
            aria-controls={`${ids}-filters`}
            onClick={() => setPanel(panel === "filters" ? null : "filters")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="dd-text">{t.filters}</span>
            {active > 0 && <span className="dd-count">{active}</span>}
          </button>
          {panel === "filters" && (
            <div className="dd-panel dd-filters" id={`${ids}-filters`} role="dialog" aria-label={t.filters}>
              <fieldset>
                <legend>{t.packSize}</legend>
                <div className="dd-chips">
                  {SIZE_ORDER.filter((k) => products.some((p) => p.variants.some((v) => v.size === k))).map((k) => (
                    <button key={k} type="button" aria-pressed={size === k} onClick={() => setSize(size === k ? null : k)}>
                      {PACK_SIZES[k].label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="dd-foot">
                <button type="button" className="dd-clear" onClick={clear} disabled={!active && !query}>
                  {t.clear}
                </button>
                <button type="button" className="btn btn-primary" onClick={shut}>
                  {t.apply(shown.length)}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="dd" ref={sortRef}>
          <button
            type="button"
            className="dd-btn dd-sort"
            aria-haspopup="listbox"
            aria-expanded={panel === "sort"}
            aria-controls={`${ids}-sort`}
            aria-label={`${t.sort}: ${t.sorts[sort]}`}
            onClick={() => setPanel(panel === "sort" ? null : "sort")}
            onKeyDown={(e) => (e.key === "ArrowDown" || e.key === "ArrowUp") && (e.preventDefault(), setPanel("sort"))}
          >
            <span className="dd-text">{t.sorts[sort]}</span>
            <Icon name="chevron" />
          </button>
          {panel === "sort" && (
            <ul className="dd-panel dd-menu" id={`${ids}-sort`} role="listbox" aria-label={t.sort} ref={sortList} onKeyDown={sortKeys}>
              {SORTS.map((k) => (
                <li
                  key={k}
                  role="option"
                  tabIndex={-1}
                  aria-selected={sort === k}
                  onClick={() => pickSort(k)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pickSort(k))}
                >
                  {t.sorts[k]}
                  {sort === k && <span aria-hidden="true">✓</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <div className="shop-tabs" role="group" aria-label={t.use}>
          {uses.map((k) => (
            <button key={k} type="button" aria-pressed={use === k} onClick={() => setUse(k)}>
              {catLabel(k)}
              <span className="shop-tab-n">{countIn(k)}</span>
            </button>
          ))}
        </div>
        <div className="result-bar">
          <p aria-live="polite">{t.showing(shown.length)}</p>
          {size && (
            <button className="result-chip" type="button" onClick={() => setSize(null)}>
              {PACK_SIZES[size].label} <Icon name="close" />
            </button>
          )}
          {(use !== "all" || active > 0) && query && (
            <button className="result-clear" type="button" onClick={clear}>
              {t.clear}
            </button>
          )}
        </div>
        {shown.length ? (
          <div className="range-grid shop-range-grid">{shown.map((p) => <div key={p.slug} style={{ display: "contents" }}>{cards[p.slug]}</div>)}</div>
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
