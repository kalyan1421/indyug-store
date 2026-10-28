import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { PinChecker } from "@/components/store/PinChecker";
import { getCatalog } from "@/lib/catalog";
import { FAQS, GOOGLE, HERO_STORY, ROTATION } from "@/lib/content";
import { fmtDate } from "@/lib/format";
import { faqLd, localBusinessLd } from "@/lib/seo";
import { inr, perLitrePaise } from "@/lib/sizes";
import { GanugaScene } from "./GanugaScene";
import { HeroStory, type StoryOil } from "./HeroStory";
import { QuickPack } from "./QuickPack";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { "en-IN": "/", "te-IN": "/te" } },
};

export default async function Home() {
  const { products, batches, zones, settings } = await getCatalog();
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  const newest = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
  const latest: Record<string, string> = {};
  for (const b of [...batches].sort((a, c) => a.pressedOn.localeCompare(c.pressedOn))) latest[b.slug] = fmtDate(b.pressedOn).toUpperCase();

  const story: StoryOil[] = HERO_STORY.filter((s) => by[s.slug]).map(({ slug, use }) => {
    const p = by[slug];
    return {
      slug,
      use,
      name: p.name,
      te: p.nameTe,
      tint: p.tint,
      from: inr(Math.min(...p.variants.map((v) => perLitrePaise(v.pricePaise, v.size)))),
    };
  });
  const meta = products.map((p) => ({ slug: p.slug, colour: p.tint, te: p.nameTe, key: p.slug.replace("-oil", "") }));
  const groundnut = by["groundnut-oil"];

  const heroCopy = (
    <>
      <p className="eyebrow hero-tag">
        100% Desi. 100% Pure. ·{" "}
        <span lang="te" className="te">
          గానుగ నూనె
        </span>
      </p>
      <h1 id="hero-title">
        <span className="line">
          <span>Pressed in</span>
        </span>{" "}
        <span className="line">
          <span>L.B. Nagar.</span>
        </span>{" "}
        <span className="line">
          <span>
            Poured for <em>you</em>.
          </span>
        </span>
      </h1>
      <p className="lede">
        Ten cold pressed oils from our unit in Bairamalguda. Every batch carries its pressing date. Our own team delivers; pay cash or UPI at
        the door.
      </p>
      <PinChecker variant="hero" />
      <div className="hero-ctas" style={{ margin: 0 }}>
        <Link className="btn btn-primary" href="/shop">
          Shop the {products.length} oils
        </Link>
        <Link className="btn btn-ghost" href="/how-its-made">
          See the press
        </Link>
      </div>
      <div className="proof-chips">
        <span>
          <Icon name="therm" /> Pressed on {fmtDate(newest.pressedOn)}
        </span>
        <span>
          <Icon name="leaf" /> Incubated at ICAR-IIOR
        </span>
        <span>
          <Icon name="shield" /> FSSAI licensed
        </span>
        <span>
          ★ {GOOGLE.rating} on Google ({GOOGLE.count})
        </span>
      </div>
    </>
  );

  return (
    <>
      <HeroStory oils={story} meta={meta} pressedOn={latest} copy={heroCopy} />

      <section className="proof-strip" aria-label="Why trust INDYUG">
        <div className="wrap">
          <div className="p">
            <b>Pressed on {fmtDate(newest.pressedOn)}</b>
            <span>Latest batch {newest.code}</span>
            <Link href="/trace">Trace any batch</Link>
          </div>
          <div className="p">
            <b>ICAR-IIOR</b>
            <span>Incubated, guided and supported by the ABI unit, Hyderabad</span>
          </div>
          <div className="p">
            <b>
              ★ {GOOGLE.rating} · {GOOGLE.count} reviews
            </b>
            <span>On Google</span>
            <a href={GOOGLE.url} rel="noopener">
              Read them
            </a>
          </div>
          <div className="p">
            <b>Same day</b>
            <span>In L.B. Nagar and nearby. Cash or UPI at the door.</span>
          </div>
        </div>
      </section>

      {groundnut && (
        <section className="section" aria-labelledby="packs-title">
          <div className="wrap home-packs">
            <div style={{ display: "grid", gap: 14 }}>
              <p className="eyebrow">Groundnut oil · the everyday one</p>
              <h2 id="packs-title">Buy by the litre. Save on the tin.</h2>
              <p className="lede">Most families start with 1 L, move to 5 L once they trust the taste, and joint families take the 15 L tin.</p>
            </div>
            <QuickPack product={groundnut} />
          </div>
        </section>
      )}

      <section className="section" id="range" style={{ paddingTop: 0 }} aria-labelledby="range-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">The range</p>
              <h2 id="range-title">Ten oils. One colour each.</h2>
              <p className="lede">Every oil has its own label colour, so you can find yours across the room.</p>
            </div>
            <Link className="link-arrow" href="/shop">
              Shop all oils
            </Link>
          </div>
          <div className="swatches" style={{ margin: "0 0 28px" }}>
            {products.map((p) => (
              <Link key={p.slug} className="swatch" href={`/oils/${p.slug}`} style={{ "--c": p.tint } as React.CSSProperties}>
                <i />
                {p.name.replace(" Oil", "").replace(" Seed", "")}
              </Link>
            ))}
          </div>
          <div className="oil-grid">
            {products.map((p) => (
              <OilCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section on-wood" id="process" aria-labelledby="process-title">
        <GanugaScene pressedOn={fmtDate(newest.pressedOn)} />
      </section>

      <section className="section" id="story" aria-labelledby="story-title">
        <div className="wrap story">
          <div className="portrait">
            <Image src="/img/founder_frame.jpg" alt="Yelgoe Satish Kumar, founder of INDYUG, holding INDYUG bottles in his office" width={1400} height={788} sizes="(min-width: 900px) 50vw, 100vw" />
          </div>
          <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
            <p className="eyebrow">Our story</p>
            <h2 id="story-title">He left JK Tyre to press oil in Hyderabad.</h2>
            <p className="lede">
              Yelgoe Satish Kumar spent years as All India Manager at JK Tyre. In 2021 he started INDYUG to bring back the oil he grew up with,
              and joined the Agri-Business Incubation unit at ICAR-IIOR for guidance on seeds and pressing.
            </p>
            <p className="quote">Rotate the seed, not the brand.</p>
            <p className="muted">Satish&apos;s rule for a healthy kitchen</p>
            <div>
              <Link className="btn btn-ghost" href="/our-story">
                Watch the 4-minute film
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper-2)" }} aria-labelledby="rotate-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Rotate the seed</p>
              <h2 id="rotate-title">A different oil every month.</h2>
              <p className="lede">Each seed brings different fats and flavours. Satish&apos;s advice: use one oil a month, then move to the next seed.</p>
            </div>
            <Link className="link-arrow" href="/guide/rotate-the-seed">
              Read the guide
            </Link>
          </div>
          <div className="rotate">
            {ROTATION.filter((r) => by[r.slug]).map((r) => (
              <div key={r.month} className="week" style={{ "--c": by[r.slug].tint } as React.CSSProperties}>
                <small>{r.month}</small>
                <b>{by[r.slug].name}</b>
                <span className="muted">{by[r.slug].uses[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="reviews-title">
        <div className="wrap cta-band">
          <div style={{ display: "grid", gap: 14 }}>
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
          <div className="card">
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

      <section className="section band-teal" id="delivery" aria-labelledby="delivery-title">
        <div className="wrap cta-band">
          <div style={{ display: "grid", gap: 16 }}>
            <p className="eyebrow">Delivery</p>
            <h2 id="delivery-title">From our press to your kitchen, same day.</h2>
            <p className="lede" style={{ color: "#cfe6e2" }}>
              Our own team delivers across L.B. Nagar and nearby areas. Pay cash when it arrives, or UPI. Free delivery over{" "}
              {inr(settings.freeDeliveryOverPaise)}.
            </p>
          </div>
          <div className="on-wood" style={{ background: "transparent", color: "inherit" }}>
            <PinChecker />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="more-title">
        <div className="wrap">
          <h2 id="more-title" className="sr-only">
            More from INDYUG
          </h2>
          <div className="cards-3">
            <div className="card">
              <p className="eyebrow">Bulk &amp; white label</p>
              <h3>15 L tins for kitchens that cook all day</h3>
              <p className="muted">Restaurants, sweet shops, caterers and tiffin centres. Regular supply on our own trucks.</p>
              <Link className="link-arrow" href="/bulk-orders">
                Ask for bulk prices
              </Link>
            </div>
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
        <div className="wrap" style={{ maxWidth: 900 }}>
          <p className="eyebrow">Questions</p>
          <h2 id="faq-title" style={{ margin: "8px 0 16px" }}>
            Before you order
          </h2>
          <FaqList faqs={FAQS.slice(0, 5)} />
          <p style={{ marginTop: 20 }}>
            <Link href="/faq">All questions</Link>
          </p>
        </div>
      </section>

      <JsonLd data={[localBusinessLd(zones), faqLd(FAQS.slice(0, 5))]} />
    </>
  );
}
