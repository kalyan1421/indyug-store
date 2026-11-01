import Image from "next/image";
import Link from "next/link";
import { defaultSize, packImage } from "@/lib/images";
import { inr, PACK_SIZES, perLitrePaise } from "@/lib/sizes";
import { common } from "@/i18n/common";
import { localize, type Locale } from "@/lib/i18n";
import type { Product } from "@/lib/types";
import { AddToCart } from "./AddToCart";

/** Product shot in its arched label frame, tinted with the oil's label colour. */
export function OilFrame({
  product,
  size,
  big = false,
  preload = false,
  className = "",
  lang = "en",
}: {
  product: Product;
  size?: Product["variants"][number]["size"];
  big?: boolean;
  preload?: boolean;
  className?: string;
  lang?: Locale;
}) {
  const s = size ?? defaultSize(product);
  return (
    <div className={`oil-frame shot ${className}`} style={{ "--c": product.tint } as React.CSSProperties}>
      <Image
        src={packImage(product, s, !big)}
        alt={common[lang].packAlt(lang === "te" ? product.nameTe : product.name, PACK_SIZES[s].label)}
        width={big ? 1024 : 520}
        height={big ? 1536 : 780}
        sizes={big ? "(min-width: 900px) 50vw, 100vw" : "(min-width: 900px) 25vw, 50vw"}
        preload={preload}
        fetchPriority={preload ? "high" : undefined}
      />
    </div>
  );
}

export function OilCard({ product, lang = "en" }: { product: Product; lang?: Locale }) {
  const t = common[lang];
  const s = defaultSize(product);
  const v = product.variants.find((x) => x.size === s)!;
  return (
    <article className="oil-card" data-reveal="up" style={{ "--c": product.tint } as React.CSSProperties}>
      <OilFrame product={product} lang={lang} />
      <div className="oil-body">
        <span className="chip chip-dot" style={{ "--c": product.tint } as React.CSSProperties}>
          {product.method}
        </span>
        <h3>
          <Link href={localize(`/oils/${product.slug}`, lang)}>{product.name}</Link>
        </h3>
        <p className="oil-te" lang="te">
          {product.nameTe}
        </p>
        <div className="oil-meta">
          <div>
            <span className="price">{inr(v.pricePaise)}</span> <span className="price-sub">/ {PACK_SIZES[s].label}</span>
          </div>
          <span className="price-sub">{inr(perLitrePaise(v.pricePaise, s))}/L</span>
        </div>
        {v.stock === 0 ? (
          <span className="soldout">{t.soldOut}</span>
        ) : (
          <AddToCart slug={product.slug} size={s}>
            {t.addSize(PACK_SIZES[s].label)}
          </AddToCart>
        )}
      </div>
    </article>
  );
}
