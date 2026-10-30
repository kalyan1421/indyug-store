"use client";

import Image from "next/image";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { home } from "@/i18n/home";
import { useCart } from "@/components/store/CartProvider";
import { ArchFrame } from "@/components/ui/ArchFrame";
import { inr, PACK_SIZES, perLitrePaise } from "@/lib/sizes";
import type { PackSize, Product } from "@/lib/types";

/** Groundnut pack banner on the home page: 1 L, 5 L, 15 L with price per litre; the photo follows the picked pack. */
export function QuickPack({ product, children }: { product: Product; children: ReactNode }) {
  const t = home[useLang()].packs;
  const { add } = useCart();
  const tiles = product.variants.filter((v) => ["1l", "5l", "15l"].includes(v.size));
  const best = tiles.reduce((a, b) => (perLitrePaise(b.pricePaise, b.size) < perLitrePaise(a.pricePaise, a.size) ? b : a)).size;
  const [size, setSize] = useState<PackSize>("1l");
  const picked = tiles.find((v) => v.size === size) ?? tiles[0];
  const litre = tiles.find((v) => v.size === "1l");
  const saved = litre ? litre.pricePaise * PACK_SIZES[picked.size].litres - picked.pricePaise : 0;
  return (
    <div className="pack-banner" style={{ "--c": product.tint } as CSSProperties}>
      <div className="pb-copy">
        {children}
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="sr-only">{t.legend}</legend>
          <div className="pack-tiles">
            {tiles.map((v) => (
              <span key={v.size} style={{ display: "contents" }}>
                <input type="radio" name="hp" id={`hp-${v.size}`} value={v.size} checked={size === v.size} onChange={() => setSize(v.size)} />
                <label htmlFor={`hp-${v.size}`}>
                  {v.size === best && <span className="best">{t.best}</span>}
                  <b>{PACK_SIZES[v.size].label}</b>
                  <span className="pp">{inr(v.pricePaise)}</span>
                  <small>{inr(perLitrePaise(v.pricePaise, v.size))}/L</small>
                </label>
              </span>
            ))}
          </div>
        </fieldset>
        <p className="pb-save" aria-live="polite">
          {saved > 0
            ? (([pre, amount, post]) => (
                <>
                  {pre}
                  <b>{amount}</b>
                  {post}
                </>
              ))(t.save(inr(saved), PACK_SIZES[picked.size].litres))
            : t.start}
        </p>
        <button className="btn btn-primary" type="button" onClick={(e) => add(product.slug, size, 1, e.currentTarget)}>
          <Icon name="cart" /> {t.add(PACK_SIZES[picked.size].label, inr(picked.pricePaise))}
        </button>
      </div>
      <div className="pb-visual">
        <ArchFrame tint={product.tint} tag={picked.imageIsConcept ? t.concept : undefined}>
          {picked.image && (
            <Image
              key={picked.size}
              className="pb-img"
              src={picked.image}
              alt={t.alt(PACK_SIZES[picked.size].label)}
              width={1024}
              height={1536}
              sizes="(min-width: 860px) 30vw, 70vw"
            />
          )}
        </ArchFrame>
        <span className="pb-size" aria-hidden="true">
          {PACK_SIZES[picked.size].label}
        </span>
      </div>
    </div>
  );
}
