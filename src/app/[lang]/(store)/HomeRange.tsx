"use client";

// Home: the whole range straight after the hero. Each oil sits in a small studio of its own label
// colour (an echo of the hero), with its sizes on the card so a shopper can pick a pack and add it
// without leaving the page. Filters match the shop's (ShopGrid.tsx).

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { AddToCart } from "@/components/store/AddToCart";
import { defaultSize, packImage } from "@/lib/images";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { OilUse, PackSize, Product } from "@/lib/types";

type UseFilter = "all" | "cooking" | "care" | "specialty";
const FILTERS: [UseFilter, string][] = [
  ["all", "All oils"],
  ["cooking", "Cooking"],
  ["care", "Hair & skin"],
  ["specialty", "Specialty"],
];
const matchesUse = (u: OilUse, f: UseFilter) => f === "all" || u === f || (u === "both" && (f === "cooking" || f === "care"));

export function RangeCard({ product }: { product: Product }) {
  const [size, setSize] = useState<PackSize>(defaultSize(product));
  const v = product.variants.find((x) => x.size === size)!;
  const href = `/oils/${product.slug}`;
  const off = v.mrpPaise > v.pricePaise ? Math.round((1 - v.pricePaise / v.mrpPaise) * 100) : 0;
  return (
    <article className="rc" style={{ "--c": product.tint } as React.CSSProperties}>
      <div className="rc-stage">
        <Link className="rc-photo" href={href} tabIndex={-1} aria-hidden="true">
          <Image src={packImage(product, size, true)} alt="" width={520} height={780} sizes="(min-width: 1100px) 20vw, (min-width: 640px) 32vw, 80vw" />
        </Link>
        <span className="rc-method">{product.method}</span>
        {off > 0 && <span className="rc-save">Save {off}%</span>}
        {product.variants.length > 1 && (
          <div className="rc-sizes" role="group" aria-label={`${product.name} pack size`}>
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
                <span className="sr-only">MRP </span>
                {inr(v.mrpPaise)}
              </s>
            )}
            <b>{inr(v.pricePaise)}</b>
          </p>
        </div>
        {v.stock === 0 ? (
          <span className="rc-cta rc-out">Sold out</span>
        ) : (
          <AddToCart slug={product.slug} size={size} className="rc-cta">
            <Icon name="cart" />
            <span>
              Add<span className="rc-long"> to Cart</span>
              <span className="sr-only">: {product.name}</span> · {PACK_SIZES[size].label}
            </span>
          </AddToCart>
        )}
      </div>
    </article>
  );
}

export function HomeRange({ products }: { products: Product[] }) {
  const [filter, setFilter] = useState<UseFilter>("all");
  const shown = products.filter((p) => matchesUse(p.use, filter));
  return (
    <section className="section range" id="range" aria-labelledby="range-title">
      <div className="wrap">
        <div className="range-head">
          <div>
            <p className="eyebrow">The range</p>
            <h2 id="range-title">
              {products.length} oils. <span>One colour each.</span>
            </h2>
          </div>
          <div className="range-tools">
            <div className="range-filters" role="group" aria-label="Show oils for">
              {FILTERS.map(([f, label]) => (
                <button key={f} type="button" className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {label} <small>{products.filter((p) => matchesUse(p.use, f)).length}</small>
                </button>
              ))}
            </div>
            <Link className="link-arrow" href="/shop">
              Shop all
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
