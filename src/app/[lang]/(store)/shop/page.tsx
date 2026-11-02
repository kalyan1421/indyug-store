import type { Metadata } from "next";
import Image from "next/image";
import { JsonLd } from "@/components/seo/JsonLd";
import { shop as dict } from "@/i18n/shop";
import { getCatalog } from "@/lib/catalog";
import { alternates, langOf, localize } from "@/lib/i18n";
import { abs } from "@/lib/seo";
import { RangeCard } from "../HomeRange";
import { ShopGrid } from "./ShopGrid";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

// The banner's bottles; each has a cut-out in public/hero/oils.
const SHELF = ["coconut-oil", "groundnut-oil", "sesame-oil", "safflower-oil", "mustard-oil"];

export async function generateMetadata({ params }: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = dict[lang].meta;
  return { title: { absolute: t.title }, description: t.description, alternates: alternates("/shop", lang) };
}

export default async function ShopPage({ params }: PageProps<"/[lang]/shop">) {
  const lang = await langOf(params);
  const t = dict[lang];
  const { products, categories } = await getCatalog(lang);
  const cards = Object.fromEntries(products.map((p) => [p.slug, <RangeCard key={p.slug} product={p} />]));
  const tint = Object.fromEntries(products.map((p) => [p.slug, p.tint]));
  return (
    <>
      <div className="wrap page-head">
        <section className="shop-banner" aria-labelledby="shop-banner-title">
          <div className="shop-banner-copy">
            <p className="eyebrow">{t.bannerKicker}</p>
            <h1 id="shop-banner-title">{t.bannerTitle}</h1>
            <p className="lede">{t.bannerText}</p>
            <ul className="shop-facts">
              {t.bannerFacts.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
            <a className="link-arrow" href={localize("/guide", lang)}>{t.guide}</a>
          </div>
          {/* five bottles on a shelf, the middle one forward */}
          <div className="shop-shelf" aria-hidden="true">
            {SHELF.map((slug, i) => (
              <span key={slug} className="shop-bottle" style={{ "--i": i, "--c": tint[slug] } as React.CSSProperties}>
                <Image src={`/hero/oils/${slug.replace(/-oil$/, "")}.webp`} alt="" width={297} height={1000} sizes="120px" priority={i === 2} />
              </span>
            ))}
          </div>
        </section>
      </div>
      <ShopGrid products={products} categories={categories} cards={cards} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(localize(`/oils/${p.slug}`, lang)), name: p.name })),
        }}
      />
    </>
  );
}
