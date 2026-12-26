import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Icon } from "@/components/Icon";
import { Stars } from "@/components/Stars";
import { RotationPlan } from "@/components/RotationPlan";
import { JsonLd } from "@/components/seo/JsonLd";
import { DeliveryMap } from "@/components/store/DeliveryMap";
import { freshPressingCutoff, getCatalog } from "@/lib/catalog";
import { SITE } from "@/lib/brand";
import { GOOGLE, HERO_STORY } from "@/lib/content";
import { fmtDate, isRecentPressing, waLink } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";
import { faqsFor } from "@/i18n/faq";
import { home } from "@/i18n/home";
import { faqLd, localBusinessLd, organizationLd, pageMeta, websiteLd } from "@/lib/seo";
import { freeDeliveryRule, inr, perLitrePaise } from "@/lib/sizes";
import { GanugaScene } from "./GanugaScene";
import { REELS } from "@/lib/reels";
import { HomeRange } from "./HomeRange";
import { HomeReels } from "./HomeReels";
import { OilHero, type HeroOil } from "./OilHero";
import { QuickPack } from "./QuickPack";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = home[lang].meta;
  return {
    title: { absolute: t.title },
    description: t.description,
    ...pageMeta("/", lang),
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await langOf(params);
  const t = home[lang];
  const h = (href: string) => localize(href, lang);
  const faqs = faqsFor(lang).slice(0, 5);
  const { products, categories, batches, zones, settings } = await getCatalog(lang);
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  const lastBatch = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0] as (typeof batches)[number] | undefined; // none before the first pressing is logged
  const newest = lastBatch && isRecentPressing(lastBatch.pressedOn, await freshPressingCutoff()) ? lastBatch : undefined; // hide a stale pressing date

  const groundnut = by["groundnut-oil"];
  const heroOils: HeroOil[] = HERO_STORY.filter((s) => by[s.slug]?.variants.length).map(({ slug, use }) => {
    const p = by[slug];
    return { slug, use: t.hero.use[slug] ?? use, name: p.name, te: p.nameTe, tint: p.tint, from: inr(Math.min(...p.variants.map((v) => perLitrePaise(v.pricePaise, v.size)))) };
  });

  const heroIntro = (
    <>
      <p className="eyebrow">
        {t.hero.eyebrow} ·{" "}
        <span lang="te" className="te">
          గానుగ నూనె
        </span>
      </p>
      <h1 id="hero-title">
        {t.hero.lead}
        <span>
          {t.hero.pre}
          <em>{t.hero.em}</em>
          {t.hero.post}
        </span>
      </h1>
      <p className="lede">{t.hero.lede}</p>
    </>
  );
  const heroActions = (
    <>
      <Link className="btn btn-primary" href={h("/shop")}>
        {t.hero.shop}
      </Link>
      <Link className="link-arrow" href={h("/how-its-made")}>
        {t.hero.how}
      </Link>
    </>
  );

  return (
    <>
      <OilHero oils={heroOils} intro={heroIntro} actions={heroActions} />

      <HomeRange products={products} categories={categories} />

      {REELS.length > 0 && <HomeReels reels={REELS} />}

      {/* The pressing date leads as a batch ticket; the other proofs read as a ledger beside it */}
      <section className="proof-strip" aria-label={t.proof.label}>
        <div className={`wrap proof-in${newest ? "" : " is-solo"}`}>
          {newest && (
          <div className="batch-ticket" data-reveal="up">
            <p className="bt-date">
              <span>{t.proof.lastPressed}</span>
              <time dateTime={newest.pressedOn}>{fmtDate(newest.pressedOn, lang)}</time>
            </p>
            <p className="bt-stub">
              <span>
                {t.proof.batch} <code>{newest.code}</code>
              </span>
              <Link className="link-arrow" href={h("/trace")}>
                {t.proof.trace}
              </Link>
            </p>
          </div>
          )}
          <ul className="proof-list" data-reveal="stagger">
            <li>
              <Icon name="star" />
              <p>
                <b>
                  {t.proof.onGoogle(GOOGLE.rating)}
                  <Stars value={Number(GOOGLE.rating)} lang={lang} />
                </b>
                <span>{t.proof.fromReviews(GOOGLE.count)}</span>
              </p>
              <a className="link-arrow" href={GOOGLE.url} rel="noopener">
                {t.proof.readThem}
              </a>
            </li>
            <li>
              <Icon name="shield" />
              <p>
                <b>ICAR-IIOR</b>
                <span>{t.proof.icarText}</span>
              </p>
            </li>
            <li>
              <Icon name="truck" />
              <p>
                <b>{t.proof.sameDay}</b>
                <span>{t.proof.sameDayText}</span>
              </p>
            </li>
          </ul>
        </div>
      </section>

      {groundnut && (
        <section className="section" aria-labelledby="packs-title">
          <div className="wrap" data-reveal="up">
            <QuickPack product={groundnut}>
              <p className="eyebrow">{t.packs.eyebrow}</p>
              <h2 id="packs-title">{t.packs.title}</h2>
              <p className="lede">{t.packs.lede}</p>
            </QuickPack>
          </div>
        </section>
      )}

      <section className="section on-wood" id="process" aria-labelledby="process-title">
        <GanugaScene pressedOn={newest ? fmtDate(newest.pressedOn, lang) : ""} batch={newest?.code ?? ""} />
      </section>

      <section className="section" id="story" aria-labelledby="story-title">
        {/* The founder still is a frame of the film, so the frame is the way into it */}
        <div className="wrap founder">
          <Link className="founder-film" href={h("/our-story")} data-reveal="wipe">
            <Image
              src="/img/founder_frame.jpg"
              alt={t.story.alt}
              width={787}
              height={1400}
              sizes="(min-width: 900px) 34vw, 100vw"
            />
            <span className="ff-play">
              <Icon name="play" />
            </span>
            <span className="ff-label">
              <b>{t.story.watch}</b>
              <span>{t.story.filmMeta}</span>
            </span>
          </Link>
          <div className="founder-copy" data-reveal="stagger">
            <h2 id="story-title">{t.story.title}</h2>
            <p className="lede">{t.story.lede}</p>
            <figure className="founder-rule">
              <blockquote>{t.story.quote}</blockquote>
              <figcaption>{t.story.quoteBy}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper-2)" }} aria-labelledby="rotate-title">
        <div className="wrap">
          <div className="section-head">
            <div data-reveal="stagger">
              <p className="eyebrow">{t.rotate.eyebrow}</p>
              <h2 id="rotate-title">{t.rotate.title}</h2>
              <p className="lede">{t.rotate.lede}</p>
            </div>
            <Link className="link-arrow" href={h("/blog/rotate-the-seed")}>
              {t.rotate.guide}
            </Link>
          </div>
          <RotationPlan products={products} lang={lang} />
        </div>
      </section>

      <section className="section" aria-labelledby="reviews-title">
        <div className="wrap cta-band">
          <div style={{ display: "grid", gap: 14 }} data-reveal="stagger">
            <p className="eyebrow">{t.reviews.eyebrow}</p>
            <h2 id="reviews-title">{t.reviews.title}</h2>
            <div className="rating">
              <span className="big">{GOOGLE.rating}</span>
              <div>
                <Stars value={Number(GOOGLE.rating)} size={22} lang={lang} />
                <span className="muted">{t.reviews.count(GOOGLE.count)}</span>
              </div>
            </div>
            <div className="hero-ctas cta-pair" style={{ margin: 0 }}>
              <a className="btn btn-ghost" href={GOOGLE.url} rel="noopener">
                {t.reviews.read}
              </a>
              <a className="btn btn-primary" href={GOOGLE.url} rel="noopener">
                <span>{t.reviews.bought}</span> <span>{t.reviews.leave}</span>
              </a>
            </div>
          </div>
          <div className="card" data-reveal="up">
            <h3>{t.reviews.expectTitle}</h3>
            <ul className="prose" style={{ paddingLeft: 18, margin: 0 }}>
              {t.reviews.expect.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="band-teal dmap" id="delivery" aria-labelledby="delivery-title">
        <DeliveryMap>
            <p className="eyebrow">{t.delivery.eyebrow}</p>
            <h2 id="delivery-title">{t.delivery.title}</h2>
            <p className="lede" style={{ color: "#cfe6e2" }}>
              {t.delivery.lede(freeDeliveryRule(settings, lang))}
            </p>
        </DeliveryMap>
      </section>

      <section className="section" aria-labelledby="more-title">
        <div className="wrap">
          <h2 id="more-title" className="sr-only">
            {t.more.title}
          </h2>
          <div className="bulk-banner" data-reveal="up">
            <div className="bb-img">
              <Image
                src="/img/bulk-kitchen.webp"
                alt={t.more.bulkAlt}
                width={1536}
                height={1024}
                sizes="(min-width: 1400px) 1400px, 100vw"
              />
            </div>
            <div className="bb-copy">
              <p className="eyebrow">{t.more.bulkEyebrow}</p>
              <h3>{t.more.bulkTitle}</h3>
              <p>{t.more.bulkText}</p>
              <ul className="bb-points">
                {t.more.bulkPoints.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <div>
                <Link className="btn btn-gold" href={h("/bulk-orders")}>
                  {t.more.bulkCta}
                </Link>
              </div>
            </div>
          </div>
          <div className="cards-2" data-reveal="stagger">
            <div className="card">
              <p className="eyebrow">{t.more.growEyebrow}</p>
              <h3>{t.more.growTitle}</h3>
              <p className="muted">{t.more.growText}</p>
              <Link className="link-arrow" href={h("/grow-with-indyug")}>
                {t.more.growLink}
              </Link>
            </div>
            <div className="card">
              <p className="eyebrow">{t.more.visitEyebrow}</p>
              <h3>{t.more.visitTitle}</h3>
              <p className="muted">{t.more.visitText}</p>
              <Link className="link-arrow" href={h("/cold-pressed-oil-lb-nagar")}>
                {t.more.visitLink}
              </Link>{" "}
              <Link className="link-arrow" href={h("/cold-pressed-oil-hyderabad")}>
                {t.more.hydLink}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section on-wood" aria-labelledby="faq-title">
        <div className="wrap faq-home">
          <div className="fh-side" data-reveal="stagger">
            <p className="eyebrow">{t.faq.eyebrow}</p>
            <h2 id="faq-title">{t.faq.title}</h2>
            <p className="lede">{t.faq.lede}</p>
            <div className="fh-help">
              <b>{t.faq.help}</b>
              <span>
                {t.faq.call}{" "}
                <a href={`tel:${SITE.phoneE164}`} className="fh-phone">
                  {SITE.phone}
                </a>{" "}
                {t.faq.orWa}
              </span>
              <a className="btn btn-wa" href={waLink(SITE.whatsapp, t.faq.waText)} rel="noopener">
                <Icon name="wa" /> {t.faq.wa}
              </a>
              <small>{t.faq.hours}</small>
            </div>
            <Link className="link-arrow" href={h("/faq")}>
              {t.faq.all}
            </Link>
          </div>
          <div className="fh-list">
            <FaqList faqs={faqs} openFirst lang={lang} />
          </div>
        </div>
      </section>

      <JsonLd data={[organizationLd(lang), websiteLd(lang), localBusinessLd(zones, lang), faqLd(faqs, lang)]} />
    </>
  );
}
