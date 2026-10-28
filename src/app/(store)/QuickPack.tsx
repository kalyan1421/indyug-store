"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { useCart } from "@/components/store/CartProvider";
import { inr, PACK_SIZES, perLitrePaise } from "@/lib/sizes";
import type { PackSize, Product } from "@/lib/types";

/** Groundnut pack picker on the home page: 1 L, 5 L, 15 L with price per litre. */
export function QuickPack({ product }: { product: Product }) {
  const { add } = useCart();
  const tiles = product.variants.filter((v) => ["1l", "5l", "15l"].includes(v.size));
  const best = tiles.reduce((a, b) => (perLitrePaise(b.pricePaise, b.size) < perLitrePaise(a.pricePaise, a.size) ? b : a)).size;
  const [size, setSize] = useState<PackSize>("1l");
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="sr-only">Pack size</legend>
        <div className="pack-tiles">
          {tiles.map((v) => (
            <span key={v.size} style={{ display: "contents" }}>
              <input type="radio" name="hp" id={`hp-${v.size}`} value={v.size} checked={size === v.size} onChange={() => setSize(v.size)} />
              <label htmlFor={`hp-${v.size}`}>
                {v.size === best && <span className="best">Best value</span>}
                <b>{PACK_SIZES[v.size].label}</b>
                <span className="pp">{inr(v.pricePaise)}</span>
                <small>{inr(perLitrePaise(v.pricePaise, v.size))}/L</small>
              </label>
            </span>
          ))}
        </div>
      </fieldset>
      <button className="btn btn-primary" type="button" onClick={(e) => add(product.slug, size, 1, e.currentTarget)}>
        <Icon name="cart" /> Add groundnut oil
      </button>
    </div>
  );
}
