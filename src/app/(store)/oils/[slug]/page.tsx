import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/FaqList";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { getCatalog, getProduct, latestBatch } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { packImage } from "@/lib/images";
import { getReviews } from "@/lib/reviews";
import { faqLd, productLd } from "@/lib/seo";
import { inr, PACK_SIZES, perLitrePaise } from "@/lib/sizes";
import type { Product } from "@/lib/types";
import { ProductMain } from "./ProductMain";
import { ReviewForm } from "./ReviewForm";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/oils/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  const first = PACK_SIZES[p.variants[0].size].label;
  const last = PACK_SIZES[p.variants[p.variants.length - 1].size].label;
  return {
    title: { absolute: `Cold Pressed ${p.name} (${p.nameRoman}) | INDYUG` },
    description: `${p.name} ${p.method.toLowerCase()} in Hyderabad. ${p.uses[0]}, ${p.uses[1].toLowerCase()}. Packs ${first}–${last}. Delivered across L.B. Nagar; COD & UPI.`,
    alternates: { canonical: `/oils/${p.slug}` },
    openGraph: { images: [{ url: packImage(p, p.variants[0].size), alt: `INDYUG ${p.name}` }] },
  };
}

function productFaqs(p: Product) {
  const heatSafe = p.use === "cooking" || p.use === "both";
  return [
    {
      q: `Is INDYUG ${p.name.toLowerCase()} ${p.method.toLowerCase().split(" (")[0]}?`,
      a: `Yes. It is ${p.method.toLowerCase()} at our unit in L.B. Nagar, Hyderabad, with no heat, chemicals or refining.`,
    },
    { q: "How should I store it?", a: "Keep the bottle closed, away from sunlight and away from the stove. Use within 6 to 9 months of the pressing date." },
    { q: p.use !== "care" ? "Can I fry with it?" : "Can I cook with it?", a: heatSafe ? (p.note ?? "") : `No. ${p.note ?? ""}` },
    { q: "Do you deliver to my area?", a: "Our own team delivers across L.B. Nagar and nearby areas. Check your pincode on this page or at checkout." },
  ];
}

export default async function ProductPage({ params }: PageProps<"/oils/[slug]">) {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const [batch, reviews] = await Promise.all([latestBatch(slug), getReviews(slug)]);
  const faqs = productFaqs(product);
  const related = products.filter((x) => x.slug !== slug && x.use === product.use).slice(0, 3);
  const rotate = related.length ? related : products.filter((x) => x.slug !== slug).slice(0, 3);
  const seedName = product.name.replace(" Oil", "");
  const oils = products.map((p) => ({ slug: p.slug, colour: p.tint, te: p.nameTe, key: p.slug.replace("-oil", "") }));

  return (
    <>
      <Crumbs items={[{ name: "Home", href: "/" }, { name: "Shop", href: "/shop" }, { name: product.name }]} />
      <ProductMain product={product} batch={batch ?? null} oils={oils} />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap" style={{ display: "grid", gap: 48 }}>
          <div className="prose">
            <h2>Use it for</h2>
            <ul className="uses" style={{ "--c": product.tint } as React.CSSProperties}>
              {product.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            {product.note && <p className="muted">{product.note}</p>}
          </div>
          <div>
            <h2 style={{ marginBottom: 16 }}>What to expect</h2>
            <div className="expect">
              <div>
                <b>Smell</b>It smells of {seedName.toLowerCase()}. That is how you know it wasn&apos;t refined.
              </div>
              <div>
                <b>Sediment</b>A little settling at the bottom is normal and comes from the press.
              </div>
              <div>
                <b>Colour</b>Changes slightly from batch to batch, because nothing is bleached.
              </div>
              <div>
                <b>Damage</b>Leaking or broken on arrival? Send a photo on WhatsApp and we replace it.
              </div>
            </div>
          </div>
          <div className="prose">
            <h2>How it&apos;s pressed</h2>
            <p>
              {seedName} seeds are cleaned and pressed slowly at our unit in Bairamalguda, L.B. Nagar. The oil rests, goes through a cloth filter
              and is bottled. It is not bleached, deodorised or mixed with any other oil, so its colour and smell can change slightly from batch to
              batch.
              {batch && ` The current batch, ${batch.code}, was pressed on ${fmtDate(batch.pressedOn)}.`}
            </p>
          </div>
          <div className="prose">
            <h2>Pack sizes and prices</h2>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Pack</th>
                    <th className="num">Price</th>
                    <th className="num">MRP</th>
                    <th className="num">Per litre</th>
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map((v) => (
                    <tr key={v.size}>
                      <td>{PACK_SIZES[v.size].label}</td>
                      <td className="num">{inr(v.pricePaise)}</td>
                      <td className="num">
                        <s>{inr(v.mrpPaise)}</s>
                      </td>
                      <td className="num">{inr(perLitrePaise(v.pricePaise, v.size))}/L</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="reviews">
            <h2>Reviews</h2>
            {reviews.length ? (
              <ul className="review-list">
                {reviews.map((r, i) => (
                  <li className="review" key={i}>
                    <div>
                      <span className="stars" aria-label={`${r.rating} out of 5 stars`}>
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </span>{" "}
                      <b>{r.name}</b>
                      {r.area && <small> · {r.area}</small>}
                    </div>
                    <p>{r.body}</p>
                    <small>{fmtDate(r.createdAt)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No reviews for this oil yet. Bought it? Tell your neighbours how it cooks.</p>
            )}
            <ReviewForm slug={slug} />
          </div>
          <div className="prose">
            <h2>Questions</h2>
            <FaqList faqs={faqs} />
          </div>
          <div>
            <h2 style={{ marginBottom: 24 }}>Rotate it with</h2>
            <div className="oil-grid">
              {rotate.map((p) => (
                <OilCard key={p.slug} product={p} />
              ))}
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={[productLd(product, `/oils/${slug}`), faqLd(faqs)]} />
    </>
  );
}
