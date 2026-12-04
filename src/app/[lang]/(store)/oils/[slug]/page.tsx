import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/FaqList";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Stars } from "@/components/Stars";
import { product as dict } from "@/i18n/product";
import { benefitsFor } from "@/lib/benefits";
import { getCatalog, getProduct, latestBatch } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";
import { packImage } from "@/lib/images";
import { getReviews } from "@/lib/reviews";
import { faqLd, productLd, pageMeta } from "@/lib/seo";
import { PACK_SIZES } from "@/lib/sizes";
import { RangeCard } from "../../HomeRange";
import { ProductMain } from "./ProductMain";
import { ReviewForm } from "./ReviewForm";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/oils/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lang = await langOf(params);
  const p = await getProduct(slug, lang);
  if (!p?.variants.length) return {};
  const t = dict[lang];
  const first = PACK_SIZES[p.variants[0].size].label;
  const last = PACK_SIZES[p.variants[p.variants.length - 1].size].label;
  return {
    title: { absolute: t.meta.title(p) },
    description: t.meta.description(p, first, last),
    ...pageMeta(`/oils/${p.slug}`, lang, { images: [{ url: packImage(p, p.variants[0].size), alt: `INDYUG ${lang === "te" ? p.nameTe : p.name}` }] }),
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/oils/[slug]">) {
  const { slug } = await params;
  const lang = await langOf(params);
  const t = dict[lang];
  const href = (path: string) => localize(path, lang);
  const { products, zones, settings } = await getCatalog(lang);
  const product = products.find((p) => p.slug === slug);
  if (!product?.variants.length) notFound(); // every pack switched off in the admin: no page to show

  const [batch, reviews] = await Promise.all([latestBatch(slug), getReviews(slug)]);
  const faqs = t.faqs(product);
  const related = products.filter((x) => x.slug !== slug && x.use === product.use);
  const rotate = [...related, ...products.filter((x) => x.slug !== slug && !related.includes(x))].slice(0, 4);
  const benefits = benefitsFor(slug, lang);
  // the seed's name ("Groundnut" / "వేరుశెనగ") and the oil's name in the page language
  const seedName = lang === "te" ? product.nameTe.replace(/\s*నూనె$/, "") : product.name.replace(" Oil", "");
  const oilName = lang === "te" ? product.nameTe : product.name;
  const oils = products.map((p) => ({ slug: p.slug, colour: p.tint, te: p.nameTe, key: p.slug.replace("-oil", "") }));

  return (
    <>
      <ProductMain
        product={product}
        batch={batch ?? null}
        pressedLabel={batch ? fmtDate(batch.pressedOn, lang) : null}
        oils={oils}
        crumbs={<Crumbs lang={lang} items={[{ name: t.crumbs.home, href: href("/") }, { name: t.crumbs.shop, href: href("/shop") }, { name: oilName }]} />}
      />

      {/* in the kitchen: what to cook with it beside what the bottle will be like */}
      {benefits && (
        <section className="section pdp-benefits" style={{ "--c": product.tint } as React.CSSProperties} aria-labelledby="benefits-title">
          <div className="wrap">
            <div className="bf-head">
              <div>
                <p className="eyebrow">{t.benefits.eyebrow(oilName)}</p>
                <h2 id="benefits-title">{t.benefits.title(oilName)}</h2>
              </div>
              <div className="bf-inside">
                <span>{t.benefits.inside}</span>
                <ul>
                  {benefits.inside.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
            <ol className="bf-grid">
              {benefits.points.map((b) => (
                <li key={b.title}>
                  <h3>{b.title}</h3>
                  <p>{b.text}</p>
                </li>
              ))}
            </ol>
            <p className="bf-note">{t.benefits.note(oilName)}</p>
          </div>
        </section>
      )}

      {/* how an oil cooks and how it was pressed: oils only, not other products */}
      {product.use !== "other" && (
        <>
      <section className="section pdp-kitchen" aria-label={t.kitchen.label(oilName)}>
        <div className="wrap pk-grid">
          <div>
            <h2>{t.kitchen.useFor}</h2>
            <ul className="use-list" style={{ "--c": product.tint } as React.CSSProperties}>
              {product.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            {product.note && <p className="muted">{product.note}</p>}
          </div>
          <div>
            <h2>{t.kitchen.expect}</h2>
            <dl className="expect-list">
              <div>
                <dt>{t.kitchen.smell}</dt>
                <dd>{t.kitchen.smellText(lang === "te" ? seedName : seedName.toLowerCase())}</dd>
              </div>
              <div>
                <dt>{t.kitchen.sediment}</dt>
                <dd>{t.kitchen.sedimentText}</dd>
              </div>
              <div>
                <dt>{t.kitchen.colour}</dt>
                <dd>{t.kitchen.colourText}</dd>
              </div>
              <div>
                <dt>{t.kitchen.damage}</dt>
                <dd>{t.kitchen.damageText}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section on-wood pdp-press" aria-labelledby="press-title">
        <div className="wrap pp-grid">
          <div className="pp-copy">
            <h2 id="press-title">{t.press.title}</h2>
            <p className="lede">{t.press.text(seedName)}</p>
            <Link className="link-arrow" href={href("/how-its-made")}>
              {t.press.process}
            </Link>
          </div>
          {batch && (
            <div className="pp-ledger">
              <dl>
                <div>
                  <dt>{t.press.batch}</dt>
                  <dd>
                    <code>{batch.code}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t.press.pressedOn}</dt>
                  <dd>{fmtDate(batch.pressedOn, lang)}</dd>
                </div>
                {batch.litres && (
                  <div>
                    <dt>{t.press.size}</dt>
                    <dd>{batch.litres} L</dd>
                  </div>
                )}
                <div>
                  <dt>{t.press.method}</dt>
                  <dd>{product.method}</dd>
                </div>
                <div>
                  <dt>{t.press.pressedAt}</dt>
                  <dd>{t.press.place}</dd>
                </div>
                <div>
                  <dt>{t.press.refined}</dt>
                  <dd>{t.press.never}</dd>
                </div>
              </dl>
              <Link className="link-arrow" href={href(`/trace#${batch.code}`)}>
                {t.press.trace}
              </Link>
            </div>
          )}
        </div>
      </section>
        </>
      )}

      <section className="section" aria-label={t.reviews.label}>
        <div className="wrap rq-grid">
          <div className="reviews">
            <h2>{t.reviews.title}</h2>
            {reviews.length ? (
              <ul className="review-list">
                {reviews.map((r, i) => (
                  <li className="review" key={i}>
                    <div className="review-head">
                      <Stars value={r.rating} lang={lang} />
                      <span className="sr-only">{t.reviews.outOf(r.rating)}</span>
                      <b>{r.name}</b>
                      {r.area && <small>{r.area}</small>}
                    </div>
                    <p>{r.body}</p>
                    <small>{fmtDate(r.createdAt, lang)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="review-empty">
                <Stars value={0} size={22} lang={lang} />
                <p>
                  <b>{t.reviews.none}</b>
                  <span>{t.reviews.noneSub}</span>
                </p>
              </div>
            )}
            <ReviewForm slug={slug} />
          </div>
          <div>
            <h2>{t.reviews.questions}</h2>
            <FaqList faqs={faqs} lang={lang} />
          </div>
        </div>
      </section>

      <section className="section pdp-rotate" aria-labelledby="rotate-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="rotate-title">{t.rotate.title}</h2>
            <Link className="link-arrow" href={href("/blog/rotate-the-seed")}>
              {t.rotate.why}
            </Link>
          </div>
          <div className="range-grid rotate-row">
            {rotate.map((p) => (
              <RangeCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>
      <JsonLd data={[productLd(product, href(`/oils/${slug}`), lang, { zones, settings }), faqLd(faqs, lang)]} />
    </>
  );
}
