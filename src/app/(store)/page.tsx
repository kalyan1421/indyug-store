import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/seo/JsonLd";
import { DeliveryMap } from "@/components/store/DeliveryMap";
import { getCatalog } from "@/lib/catalog";
import { SITE } from "@/lib/brand";
import { FAQS, GOOGLE, HERO_STORY, ROTATION, SITE_EXTRA } from "@/lib/content";
import { fmtDate, waLink } from "@/lib/format";
import { faqLd, localBusinessLd } from "@/lib/seo";
import { inr, perLitrePaise } from "@/lib/sizes";
import { GanugaScene } from "./GanugaScene";
import { HomeRange } from "./HomeRange";
import { OilHero, type HeroOil } from "./OilHero";
import { QuickPack } from "./QuickPack";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { "en-IN": "/", "te-IN": "/te" } },
};

export default async function Home() {
  const { products, batches, zones, settings } = await getCatalog();
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  const newest = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];

  const groundnut = by["groundnut-oil"];
  const heroOils: HeroOil[] = HERO_STORY.filter((s) => by[s.slug]).map(({ slug, use }) => {
    const p = by[slug];
    return { slug, use, name: p.name, te: p.nameTe, tint: p.tint, from: inr(Math.min(...p.variants.map((v) => perLitrePaise(v.pricePaise, v.size)))) };
  });

  const heroIntro = (
    <>
      <p className="eyebrow">
        Wood-pressed in L.B. Nagar ·{" "}
        <span lang="te" className="te">
          గానుగ నూనె
        </span>
      </p>
      <h1 id="hero-title">
        Pure cold pressed oils, <span>fresh from <em>our press</em>.</span>
      </h1>
      <p className="lede">Ten oils, slow-pressed in a wooden ganuga. Every bottle is batch‑dated and delivered by our own team.</p>
    </>
  );
  const heroActions = (
    <>
      <Link className="btn btn-primary" href="/shop">
        Shop all oils
      </Link>
      <Link className="link-arrow" href="/how-its-made">
        How we press
      </Link>
    </>
  );

  return (
    <>
      <OilHero oils={heroOils} intro={heroIntro} actions={heroActions} />

      <HomeRange products={products} />

      {/* The pressing date leads as a batch ticket; the other proofs read as a ledger beside it */}
      <section className="proof-strip" aria-label="Why trust INDYUG">
        <div className="wrap proof-in">
          <div className="batch-ticket" data-reveal="up">
            <p className="bt-date">
              <span>Last pressed</span>
              <time dateTime={newest.pressedOn}>{fmtDate(newest.pressedOn)}</time>
            </p>
            <p className="bt-stub">
              <span>
                Batch <code>{newest.code}</code>
              </span>
              <Link className="link-arrow" href="/trace">
                Trace any batch
              </Link>
            </p>
          </div>
          <ul className="proof-list" data-reveal="stagger">
            <li>
              <Icon name="star" />
              <p>
                <b>
                  {GOOGLE.rating} on Google
                  {/* outlined row, with a filled row on top cut to the rating */}
                  <span className="stars" style={{ "--fill": `${(Number(GOOGLE.rating) / 5) * 100}%` } as React.CSSProperties} aria-hidden="true">
                    {[0, 1].map((row) => (
                      <span key={row}>
                        {[0, 1, 2, 3, 4].map((i) => (
                          <Icon key={i} name="star" />
                        ))}
                      </span>
                    ))}
                  </span>
                </b>
                <span>From {GOOGLE.count} reviews</span>
              </p>
              <a className="link-arrow" href={GOOGLE.url} rel="noopener">
                Read them
              </a>
            </li>
            <li>
              <Icon name="shield" />
              <p>
                <b>ICAR-IIOR</b>
                <span>Incubated, guided and supported by the ABI unit, Hyderabad</span>
              </p>
            </li>
            <li>
              <Icon name="truck" />
              <p>
                <b>Same-day delivery</b>
                <span>In L.B. Nagar and nearby. Cash or UPI at the door.</span>
              </p>
            </li>
          </ul>
        </div>
      </section>

      {groundnut && (
        <section className="section" aria-labelledby="packs-title">
          <div className="wrap" data-reveal="up">
            <QuickPack product={groundnut}>
              <p className="eyebrow">Groundnut oil · the everyday one</p>
              <h2 id="packs-title">Buy by the litre. Save on the tin.</h2>
              <p className="lede">Most families start with 1 L, move to 5 L once they trust the taste, and joint families take the 15 L tin.</p>
            </QuickPack>
          </div>
        </section>
      )}

      <section className="section on-wood" id="process" aria-labelledby="process-title">
        <GanugaScene pressedOn={fmtDate(newest.pressedOn)} batch={newest.code} />
      </section>

      <section className="section" id="story" aria-labelledby="story-title">
        {/* The founder still is a frame of the film, so the frame is the way into it */}
        <div className="wrap founder">
          <Link className="founder-film" href="/our-story" data-reveal="wipe">
            <Image
              src="/img/founder_frame.jpg"
              alt="Yelgoe Satish Kumar, founder of INDYUG, at his desk with two bottles of INDYUG groundnut oil"
              width={787}
              height={1400}
              sizes="(min-width: 900px) 34vw, 100vw"
            />
            <span className="ff-play">
              <Icon name="play" />
            </span>
            <span className="ff-label">
              <b>Watch the film</b>
              <span>4 minutes · Satish&apos;s story</span>
            </span>
          </Link>
          <div className="founder-copy" data-reveal="stagger">
            <h2 id="story-title">He left JK Tyre to press oil in Hyderabad.</h2>
            <p className="lede">
              Yelgoe Satish Kumar spent years as All India Manager at JK Tyre. In 2021 he started INDYUG to bring back the oil he grew up with,
              and joined the Agri-Business Incubation unit at ICAR-IIOR for guidance on seeds and pressing.
            </p>
            <figure className="founder-rule">
              <blockquote>Rotate the seed, not the brand.</blockquote>
              <figcaption>Satish&apos;s rule for a healthy kitchen</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper-2)" }} aria-labelledby="rotate-title">
        <div className="wrap">
          <div className="section-head">
            <div data-reveal="stagger">
              <p className="eyebrow">Rotate the seed</p>
              <h2 id="rotate-title">A different oil every month.</h2>
              <p className="lede">Each seed brings different fats and flavours. Satish&apos;s advice: use one oil a month, then move to the next seed.</p>
            </div>
            <Link className="link-arrow" href="/guide/rotate-the-seed">
              Read the guide
            </Link>
          </div>
          <ol className="rotate" data-reveal="stagger">
            {ROTATION.filter((r) => by[r.slug]).map((r, i, all) => {
              const p = by[r.slug];
              return (
                <li key={r.month} className="rot" style={{ "--c": p.tint } as React.CSSProperties}>
                  <p className="rot-step" aria-hidden="true">
                    <span className="rot-dot">{i + 1}</span>
                    {i === all.length - 1 && <span className="rot-loop">then start again</span>}
                  </p>
                  <Link className="rot-card" href={`/oils/${p.slug}`}>
                    <span className="rot-num" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="rot-bottle">
                      <Image src={`/hero/oils/${p.slug.replace(/-oil$/, "")}.webp`} alt="" fill sizes="120px" />
                    </span>
                    <span className="rot-copy">
                      <small>{r.month}</small>
                      <b>{p.name}</b>
                      <span lang="te" className="te">
                        {p.nameTe}
                      </span>
                      <span className="rot-use">{p.uses[0]}</span>
                      <span className="rot-go">
                        Shop {p.name.replace(/ Oil$/, "").toLowerCase()} oil <Icon name="arrow" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="reviews-title">
        <div className="wrap cta-band">
          <div style={{ display: "grid", gap: 14 }} data-reveal="stagger">
            <p className="eyebrow">Neighbours</p>
            <h2 id="reviews-title">What our customers say on Google</h2>
            <div className="rating">
              <span className="big">{GOOGLE.rating}</span>
              <div>
                <div className="stars" aria-hidden="true">
                  ★★★★★
                </div>
                <span className="muted">{GOOGLE.count} reviews on Google · we&apos;re just getting started</span>
              </div>
            </div>
            <div className="hero-ctas" style={{ margin: 0 }}>
              <a className="btn btn-ghost" href={GOOGLE.url} rel="noopener">
                Read the reviews
              </a>
              <a className="btn btn-primary" href={GOOGLE.url} rel="noopener">
                Bought from us? Leave one
              </a>
            </div>
          </div>
          <div className="card" data-reveal="up">
            <h3>What to expect from your first bottle</h3>
            <ul className="prose" style={{ paddingLeft: 18, margin: 0 }}>
              <li>It smells of the seed. That&apos;s how you know it wasn&apos;t refined.</li>
              <li>A little sediment at the bottom is normal; it settles from the press.</li>
              <li>Colour changes slightly from batch to batch.</li>
              <li>Leaking or damaged? Send a photo on WhatsApp and we&apos;ll replace it.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="band-teal dmap" id="delivery" aria-labelledby="delivery-title">
        <DeliveryMap>
            <p className="eyebrow">Delivery</p>
            <h2 id="delivery-title">From our press to your kitchen, same day.</h2>
            <p className="lede" style={{ color: "#cfe6e2" }}>
              Our own team delivers across L.B. Nagar and nearby areas. Pay cash when it arrives, or UPI. Free delivery over{" "}
              {inr(settings.freeDeliveryOverPaise)}.
            </p>
        </DeliveryMap>
      </section>

      <section className="section" aria-labelledby="more-title">
        <div className="wrap">
          <h2 id="more-title" className="sr-only">
            More from INDYUG
          </h2>
          <div className="bulk-banner" data-reveal="up">
            <div className="bb-img">
              <Image
                src="/img/bulk-kitchen.webp"
                alt="INDYUG 5 litre tubs of sesame, coconut, mustard, groundnut and safflower oil beside a 15 litre groundnut oil tin on a kitchen counter"
                width={1536}
                height={1024}
                sizes="(min-width: 1400px) 1400px, 100vw"
              />
            </div>
            <div className="bb-copy">
              <p className="eyebrow">Bulk &amp; white label</p>
              <h3>15 L tins for kitchens that cook all day</h3>
              <p>Restaurants, sweet shops, caterers and tiffin centres. Regular supply on our own trucks, at bulk prices.</p>
              <ul className="bb-points">
                <li>5 L tubs and 15 L tins</li>
                <li>Weekly or monthly supply</li>
                <li>Your brand on our oil</li>
              </ul>
              <div>
                <Link className="btn btn-gold" href="/bulk-orders">
                  Ask for bulk prices
                </Link>
              </div>
            </div>
          </div>
          <div className="cards-2" data-reveal="stagger">
            <div className="card">
              <p className="eyebrow">Grow with INDYUG</p>
              <h3>Run an INDYUG outlet in your area</h3>
              <p className="muted">Reseller, outlet and franchise options for people who want to sell honest oil.</p>
              <Link className="link-arrow" href="/grow-with-indyug">
                See how it works
              </Link>
            </div>
            <div className="card">
              <p className="eyebrow">Visit us</p>
              <h3>Watch the press at work</h3>
              <p className="muted">Come to the unit in Bairamalguda, L.B. Nagar. Call ahead and we&apos;ll show you around.</p>
              <Link className="link-arrow" href="/cold-pressed-oil-lb-nagar">
                Directions and hours
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section on-wood" aria-labelledby="faq-title">
        <div className="wrap faq-home">
          <div className="fh-side" data-reveal="stagger">
            <p className="eyebrow">Questions</p>
            <h2 id="faq-title">Before you order</h2>
            <p className="lede">Short answers to what people ask us most.</p>
            <div className="fh-help">
              <b>Still unsure? Ask a person.</b>
              <span>
                Call{" "}
                <a href={`tel:${SITE.phoneE164}`} className="fh-phone">
                  {SITE.phone}
                </a>{" "}
                or message us on WhatsApp.
              </span>
              <a className="btn btn-wa" href={waLink(SITE.whatsapp, "Hi INDYUG, I have a question about your oils.")} rel="noopener">
                <Icon name="wa" /> WhatsApp us
              </a>
              <small>{SITE_EXTRA.hours}</small>
            </div>
            <Link className="link-arrow" href="/faq">
              All questions
            </Link>
          </div>
          <div className="fh-list">
            <FaqList faqs={FAQS.slice(0, 5)} openFirst />
          </div>
        </div>
      </section>

      <JsonLd data={[localBusinessLd(zones), faqLd(FAQS.slice(0, 5))]} />
    </>
  );
}
