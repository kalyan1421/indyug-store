import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { getCatalog } from "@/lib/catalog";
import { abs } from "@/lib/seo";
import { PACK_SIZES } from "@/lib/sizes";
import { ShopGrid } from "./ShopGrid";

export const metadata: Metadata = {
  title: { absolute: "Buy Cold Pressed Oil Online, Hyderabad | INDYUG" },
  description: "Shop 10 cold pressed oils by pack size, 50 ml to 15 L. Price per litre shown. Delivered by INDYUG in Hyderabad. Pay COD or UPI.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const { products } = await getCatalog();
  const cards = Object.fromEntries(products.map((p) => [p.slug, <OilCard key={p.slug} product={p} />]));
  const sizes = products.flatMap((p) => p.variants.map((v) => v.size));
  return (
    <>
      <div className="wrap page-head">
        <p className="eyebrow">Shop</p>
        <h1>All {products.length} oils</h1>
        <p className="lede">
          Pick by what you cook, or by the pack size you need. Every price shows the cost per litre, so you can see when the bigger pack is
          better value. Packs from {PACK_SIZES[sizes.includes("50ml") ? "50ml" : "200ml"].label} to 15 L.
        </p>
      </div>
      <ShopGrid products={products} cards={cards} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/oils/${p.slug}`), name: p.name })),
        }}
      />
    </>
  );
}
