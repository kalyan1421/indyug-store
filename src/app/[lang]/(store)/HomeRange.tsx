"use client";

// Home: the whole range straight after the hero. Each oil sits in a small studio of its own label
// colour (an echo of the hero), with its sizes on the card so a shopper can pick a pack and add it
// without leaving the page. Filters match the shop's (ShopGrid.tsx).

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { useHref, useLang } from "@/components/LangProvider";
import { home } from "@/i18n/home";
import { AddToCart } from "@/components/store/AddToCart";
import { defaultSize, packImage } from "@/lib/images";
import { inr, PACK_SIZES } from "@/lib/sizes";
import { categoryName, inCategory, isOil } from "@/lib/categories";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import type { Category, PackSize, Product } from "@/lib/types";

export function RangeCard({ product }: { product: Product }) {
  return product.variants.length ? <PricedCard product={product} /> : <SoonCard product={product} />;
}

/** An oil with no priced pack yet: no product page, just a WhatsApp question. */
function SoonCard({ product }: { product: Product }) {
  const t = home[useLang()].range;
  const ask = waLink(SITE.whatsapp, t.askText(product.name));
  return (
    <article className="rc rc-soon" style={{ "--c": product.tint } as React.CSSProperties}>
      <div className="rc-stage">
        <a className="rc-photo" href={ask} tabIndex={-1} aria-hidden="true" rel="noopener">
          <Image src={packImage(product, "1l", true)} alt={["INDYUG " + product.name, product.method.toLowerCase()].filter(Boolean).join(", ")} width={520} height={780} sizes="(min-width: 1100px) 20vw, (min-width: 640px) 32vw, 80vw" />
        </a>
        {product.method && <span className="rc-method">{product.method}</span>}
        <span className="rc-save">{t.soon}</span>
      </div>
      <div className="rc-body">
        <div className="rc-head">
          <div>
            <h3>{product.name}</h3>
            <p className="rc-sub" lang="te">
              {product.nameTe}
            </p>
          </div>
        </div>
        <a className="rc-cta" href={ask} rel="noopener">
          <span>
            {t.ask}
            <span className="sr-only">: {product.name}</span>
          </span>
        </a>
      </div>
    </article>
  );
}

function PricedCard({ product }: { product: Product }) {
  const t = home[useLang()].range;
  const [size, setSize] = useState<PackSize>(defaultSize(product));
  const v = product.variants.find((x) => x.size === size)!;
  const href = useHref()(`/oils/${product.slug}`);
  const off = v.mrpPaise > v.pricePaise ? Math.round((1 - v.pricePaise / v.mrpPaise) * 100) : 0;
  return (
    <article className="rc" style={{ "--c": product.tint } as React.CSSProperties}>
      <div className="rc-stage">
        <Link className="rc-photo" href={href} tabIndex={-1} aria-hidden="true">
          <Image src={packImage(product, size, true)} alt={["INDYUG " + product.name, product.method.toLowerCase()].filter(Boolean).join(", ")} width={520} height={780} sizes="(min-width: 1100px) 20vw, (min-width: 640px) 32vw, 80vw" />
        </Link>
        {product.method && <span className="rc-method">{product.method}</span>}
        {off > 0 && <span className="rc-save">{t.save(off)}</span>}
        {product.variants.length > 1 && (
          <div className="rc-sizes" role="group" aria-label={t.packSize(product.name)}>
            {product.variants.map((x) => (
              <button key={x.size} type="button" aria-pressed={x.size === size} onClick={() => setSize(x.size)}>
                {PACK_SIZES[x.size].label.replace(" ", " ") /* narrow space keeps "200 ml" tight in the bar */}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="rc-body">
        <div className="rc-head">
          <div>
            <h3>
              <Link href={href}>{product.name}</Link>
            </h3>
            <p className="rc-sub" lang="te">
              {product.nameTe}
            </p>
          </div>
          <p className="rc-price">
            {off > 0 && (
              <s>
                <span className="sr-only">{t.mrp}</span>
                {inr(v.mrpPaise)}
              </s>
            )}
            <b>{inr(v.pricePaise)}</b>
          </p>
        </div>
        {v.stock === 0 ? (
          <span className="rc-cta rc-out">{t.soldOut}</span>
        ) : (
          <AddToCart slug={product.slug} size={size} className="rc-cta">
            <Icon name="cart" />
            <span>
              {t.add}
              <span className="rc-long">{t.toCart}</span>
              <span className="sr-only">: {product.name}</span> · {PACK_SIZES[size].label}
            </span>
          </AddToCart>
        )}
      </div>
    </article>
  );
}

export function HomeRange({ products: all, categories }: { products: Product[]; categories: Category[] }) {
  const products = all.filter(isOil); // the home "range" is the oils; other products live in the shop
  const lang = useLang();
  const t = home[lang].range;
  const href = useHref();
  const [filter, setFilter] = useState("all");
  const shown = products.filter((p) => inCategory(p, filter));
  // Categories with no oil in them yet stay out of the filter row.
  const filters = ["all", ...categories.filter((c) => products.some((p) => inCategory(p, c.slug))).map((c) => c.slug)];
  const label = (slug: string) => (slug === "all" ? t.filters.all : categoryName(categories.find((c) => c.slug === slug)!, lang));
  return (
    <section className="section range" id="range" aria-labelledby="range-title">
      <div className="wrap">
        <div className="range-head">
          <div>
            <p className="eyebrow">{t.eyebrow}</p>
            <h2 id="range-title">
              {t.count(products.length)} <span>{t.colour}</span>
            </h2>
          </div>
          <div className="range-tools">
            <div className="range-filters" role="group" aria-label={t.showFor}>
              {filters.map((f) => (
                <button key={f} type="button" className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {label(f)} <small>{products.filter((p) => inCategory(p, f)).length}</small>
                </button>
              ))}
            </div>
            <Link className="link-arrow" href={href("/shop")}>
              {t.shopAll}
            </Link>
          </div>
        </div>
        <div className="range-grid">
          {shown.map((p) => (
            <RangeCard key={p.slug} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
