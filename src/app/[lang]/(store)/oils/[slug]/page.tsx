import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/FaqList";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Stars } from "@/components/Stars";
import { BENEFITS } from "@/lib/benefits";
import { getCatalog, getProduct, latestBatch } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { packImage } from "@/lib/images";
import { getReviews } from "@/lib/reviews";
import { faqLd, productLd } from "@/lib/seo";
import { PACK_SIZES } from "@/lib/sizes";
import type { Product } from "@/lib/types";
import { RangeCard } from "../../HomeRange";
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
  const related = products.filter((x) => x.slug !== slug && x.use === product.use);
  const rotate = [...related, ...products.filter((x) => x.slug !== slug && !related.includes(x))].slice(0, 4);
  const benefits = BENEFITS[slug];
  const seedName = product.name.replace(" Oil", "");
  const oils = products.map((p) => ({ slug: p.slug, colour: p.tint, te: p.nameTe, key: p.slug.replace("-oil", "") }));

  return (
    <>
      <ProductMain
        product={product}
        batch={batch ?? null}
        oils={oils}
        crumbs={<Crumbs items={[{ name: "Home", href: "/" }, { name: "Shop", href: "/shop" }, { name: product.name }]} />}
      />

      {/* in the kitchen: what to cook with it beside what the bottle will be like */}
      {benefits && (
        <section className="section pdp-benefits" style={{ "--c": product.tint } as React.CSSProperties} aria-labelledby="benefits-title">
          <div className="wrap">
            <div className="bf-head">
              <div>
                <p className="eyebrow">Why {product.name.toLowerCase()}</p>
                <h2 id="benefits-title">Benefits of {product.name.toLowerCase()}</h2>
              </div>
              <div className="bf-inside">
                <span>What&apos;s in it</span>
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
            <p className="bf-note">
              Typical values for {product.name.toLowerCase()}, not a lab test of this batch. Traditional uses are shared as families practise them at
              home, not as medical advice.
            </p>
          </div>
        </section>
      )}

      <section className="section pdp-kitchen" aria-label={`Using ${product.name.toLowerCase()}`}>
        <div className="wrap pk-grid">
          <div>
            <h2>Use it for</h2>
            <ul className="use-list" style={{ "--c": product.tint } as React.CSSProperties}>
              {product.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            {product.note && <p className="muted">{product.note}</p>}
          </div>
          <div>
            <h2>What to expect</h2>
            <dl className="expect-list">
              <div>
                <dt>Smell</dt>
                <dd>It smells of {seedName.toLowerCase()}. That is how you know it wasn&apos;t refined.</dd>
              </div>
              <div>
                <dt>Sediment</dt>
                <dd>A little settling at the bottom is normal and comes from the press.</dd>
              </div>
              <div>
                <dt>Colour</dt>
                <dd>Changes slightly from batch to batch, because nothing is bleached.</dd>
              </div>
              <div>
                <dt>Damage</dt>
                <dd>Leaking or broken on arrival? Send a photo on WhatsApp and we replace it.</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section on-wood pdp-press" aria-labelledby="press-title">
        <div className="wrap pp-grid">
          <div className="pp-copy">
            <h2 id="press-title">How it&apos;s pressed</h2>
            <p className="lede">
              {seedName} seeds are cleaned and pressed slowly at our unit in Bairamalguda, L.B. Nagar. The oil rests, goes through a cloth filter
              and is bottled. It is not bleached, deodorised or mixed with any other oil, so its colour and smell can change slightly from batch to
              batch.
            </p>
            <Link className="link-arrow" href="/how-its-made">
              The whole process
            </Link>
          </div>
          {batch && (
            <div className="pp-ledger">
              <dl>
                <div>
                  <dt>Batch</dt>
                  <dd>
                    <code>{batch.code}</code>
                  </dd>
                </div>
                <div>
                  <dt>Pressed on</dt>
                  <dd>{fmtDate(batch.pressedOn)}</dd>
                </div>
                {batch.litres && (
                  <div>
                    <dt>Batch size</dt>
                    <dd>{batch.litres} L</dd>
                  </div>
                )}
                <div>
                  <dt>Method</dt>
                  <dd>{product.method}</dd>
                </div>
                <div>
                  <dt>Pressed at</dt>
                  <dd>Bairamalguda, L.B. Nagar</dd>
                </div>
                <div>
                  <dt>Refined</dt>
                  <dd>Never</dd>
                </div>
              </dl>
              <Link className="link-arrow" href={`/trace#${batch.code}`}>
                Trace this batch
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section" aria-label="Reviews and questions">
        <div className="wrap rq-grid">
          <div className="reviews">
            <h2>Reviews</h2>
            {reviews.length ? (
              <ul className="review-list">
                {reviews.map((r, i) => (
                  <li className="review" key={i}>
                    <div className="review-head">
                      <Stars value={r.rating} />
                      <span className="sr-only">{r.rating} out of 5 stars</span>
                      <b>{r.name}</b>
                      {r.area && <small>{r.area}</small>}
                    </div>
                    <p>{r.body}</p>
                    <small>{fmtDate(r.createdAt)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="review-empty">
                <Stars value={0} size={22} />
                <p>
                  <b>No reviews for this oil yet.</b>
                  <span>Bought it? Tell your neighbours how it cooks.</span>
                </p>
              </div>
            )}
            <ReviewForm slug={slug} />
          </div>
          <div>
            <h2>Questions</h2>
            <FaqList faqs={faqs} />
          </div>
        </div>
      </section>

      <section className="section pdp-rotate" aria-labelledby="rotate-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="rotate-title">Rotate it with</h2>
            <Link className="link-arrow" href="/guide/rotate-the-seed">
              Why rotate oils
            </Link>
          </div>
          <div className="range-grid rotate-row">
            {rotate.map((p) => (
              <RangeCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>
      <JsonLd data={[productLd(product, `/oils/${slug}`), faqLd(faqs)]} />
    </>
  );
}
