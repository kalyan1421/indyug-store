import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { shop as dict } from "@/i18n/shop";
import { getCatalog } from "@/lib/catalog";
import { alternates, localize, type Locale } from "@/lib/i18n";
import { abs } from "@/lib/seo";
import { PACK_SIZES } from "@/lib/sizes";
import { ShopGrid } from "./ShopGrid";

export async function generateMetadata({ params }: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const t = dict[lang].meta;
  return { title: { absolute: t.title }, description: t.description, alternates: alternates("/shop", lang) };
}

export default async function ShopPage({ params }: PageProps<"/[lang]/shop">) {
  const lang = (await params).lang as Locale;
  const t = dict[lang];
  const { products } = await getCatalog(lang);
  const cards = Object.fromEntries(products.map((p) => [p.slug, <OilCard key={p.slug} product={p} lang={lang} />]));
  const sizes = products.flatMap((p) => p.variants.map((v) => v.size));
  return (
    <>
      <div className="wrap page-head">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title(products.length)}</h1>
        <p className="lede">{t.lede(PACK_SIZES[sizes.includes("50ml") ? "50ml" : "200ml"].label)}</p>
      </div>
      <ShopGrid products={products} cards={cards} />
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
