"use client";

import { useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";
import { PACK_SIZES } from "@/lib/sizes";
import { useCart } from "./CartProvider";

/**
 * Basket items that can't be ordered as they are: sold out, fewer left than asked for, or off sale. They don't count
 * in the total, but they stop the order, so they are always shown, with the button that fixes each one.
 */
export function BasketProblems({ id }: { id?: string }) {
  const { catalog, totals, setQty } = useCart();
  const lang = useLang();
  const t = common[lang];
  if (!totals.problems.length) return null;
  return (
    <section className="bk-problems" id={id} aria-label={t.cantOrder} role="status">
      <b>{t.cantOrder}</b>
      <ul>
        {totals.problems.map((p) => {
          const product = catalog.products.find((x) => x.slug === p.slug);
          const name = (lang === "te" && product?.nameTe) || product?.name || t.anItem;
          const size = PACK_SIZES[p.size]?.label ?? p.size;
          const left = p.reason === "short_stock" ? (p.available ?? 0) : 0;
          return (
            <li key={`${p.slug}-${p.size}`}>
              <span>
                <b>
                  {name} {size}
                </b>
                <small>{left ? t.onlyLeft(left) : p.reason === "out_of_stock" ? t.soldOut : t.offSale}</small>
              </span>
              {left > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(p.slug, p.size, left)}>
                  {t.takeLeft(left)}
                  <span className="sr-only">: {name} {size}</span>
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(p.slug, p.size, 0)}>
                {t.remove}
                <span className="sr-only">: {name} {size}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
