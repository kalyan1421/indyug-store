import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { RotationPlan } from "@/components/RotationPlan";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { blog, guide } from "@/i18n/guide";
import { getPost, getPosts } from "@/lib/blog";
import { getCatalog } from "@/lib/catalog";
import { ROTATION } from "@/lib/content";
import { SITE } from "@/lib/brand";
import { fmtDate, waLink } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";
import { faqsFrom, plainText, renderMarkdown } from "@/lib/markdown";
import { abs, articleLd, faqLd, pageMeta } from "@/lib/seo";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

// A blog post (Admin → Blog; the old guide articles live here too, /guide/<slug> redirects). It reads as: a header with the short answer up front, the body beside a sticky aside (the oils it
// talks about, and the way to buy them), anything extra the article has (the rotation plan and Satish's reel),
// then the other articles.

/** The oils some posts are about, shown in the aside (other posts show "how we press" instead). */
const ARTICLE_OILS: Record<string, string[]> = {
  "rotate-the-seed": ROTATION.map((r) => r.slug),
  "which-oil-for-deepam": ["sesame-oil"],
  "how-much-cooking-oil-per-month": ["groundnut-oil", "safflower-oil", "sesame-oil"],
  "used-cooking-oil-reuse-disposal": ["safflower-oil", "sesame-oil"],
  "smoke-point-of-cooking-oils": ["safflower-oil", "sesame-oil", "groundnut-oil"],
  "cold-pressed-oil-home-delivery-hyderabad": ["groundnut-oil", "coconut-oil", "mustard-oil", "safflower-oil", "sesame-oil"],
  "oil-for-kids-lunch-box": ["safflower-oil", "groundnut-oil", "sesame-oil"],
  "is-dark-oil-adulterated": ["groundnut-oil", "coconut-oil"],
  "ariselu-hard-or-breaking-in-oil": ["safflower-oil", "groundnut-oil"],
  "garelu-soaking-up-too-much-oil": ["safflower-oil", "groundnut-oil"],
  "ganuga-oil-hyderabad-questions-to-ask": ["groundnut-oil", "coconut-oil", "mustard-oil", "safflower-oil", "sesame-oil"],
  "cold-pressed-groundnut-oil-hyderabad": ["groundnut-oil"],
  "cooking-oil-names-in-telugu-english-hindi": ["groundnut-oil", "coconut-oil", "mustard-oil", "safflower-oil", "sesame-oil"],
  "ganuga-nuvvula-nune-hyderabad": ["sesame-oil"],
  "coconut-oil-for-cooking-telugu-kitchen": ["coconut-oil"],
  "cold-pressed-oil-shelf-life": ["groundnut-oil", "coconut-oil", "safflower-oil", "sesame-oil"],
  "how-many-kg-groundnuts-for-1-litre-oil": ["groundnut-oil"],
  "filtered-vs-cold-pressed-groundnut-oil": ["groundnut-oil"],
  "groundnut-oil-vs-mustard-oil": ["groundnut-oil", "mustard-oil"],
};

export async function generateStaticParams() {
  return (await getPosts("en")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lang = await langOf(params);
  const a = await getPost(slug, lang);
  if (!a) return {};
  const path = `/blog/${a.slug}`;
  const og = { type: "article" as const, publishedTime: a.publishedAt, modifiedTime: a.updatedAt, ...(a.cover ? { images: [{ url: abs(a.cover), width: 1200, height: 630, alt: a.title }] } : {}) };
  // A post without a Telugu version shows English text at /te/blog/…: point both URLs at the English one so
  // the same text isn't indexed twice, and don't announce a Telugu alternate that doesn't exist.
  const hasTelugu = lang === "te" ? a.translated : Boolean((await getPost(slug, "te"))?.translated);
  const meta = hasTelugu ? pageMeta(path, lang, og) : { ...pageMeta(path, "en", og), alternates: { canonical: path, languages: { "en-IN": path, "x-default": path } } };
  return {
    title: { absolute: blog[lang].articleMeta(a.title) },
    description: a.summary,
    ...meta,
  };
}

export default async function Article({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { slug } = await params;
  const lang = await langOf(params);
  const t = guide[lang];
  const b = blog[lang];
  const [a, all, { products }] = await Promise.all([getPost(slug, lang), getPosts(lang), getCatalog(lang)]);
  if (!a) notFound();
  const oils = (ARTICLE_OILS[a.slug] ?? []).map((s) => products.find((p) => p.slug === s)).filter((p) => p !== undefined);
  const words = plainText(`${a.summary} ${a.body}`).split(/\s+/).length;
  const faqs = faqsFrom(a.body);
  const minutes = Math.max(1, Math.round(words / 200));
  const others = all.filter((x) => x.slug !== a.slug).slice(0, 3);

  return (
    <>
      <header className="art-head">
        <Crumbs items={[{ name: t.home, href: "/" }, { name: b.eyebrow, href: "/blog" }, { name: a.title }]} lang={lang} />
        <div className="wrap art-head-inner" data-reveal="stagger">
          <p className="art-meta">
            <span className="eyebrow">{b.eyebrow}</span>
            <span>{t.minRead(minutes)}</span>
            <span>
              {t.updated} <time dateTime={a.updatedAt}>{fmtDate(a.updatedAt.slice(0, 10), lang)}</time>
            </span>
          </p>
          <h1>{a.title}</h1>
          <div className="art-answer">
            <span className="art-answer-icon" aria-hidden="true">
              <Icon name="leaf" />
            </span>
            <p>
              <b>{t.shortAnswer}</b> {a.summary}
            </p>
          </div>
        </div>
      </header>

      <div className="wrap art-body">
        <article className="art-prose" lang={a.translated ? lang : "en"}>
          {a.cover && (
            <figure className="art-cover">
              <Image src={a.cover} alt={a.title} width={1200} height={630} sizes="(min-width: 900px) 760px, 100vw" priority />
            </figure>
          )}
          {!a.translated && <p className="notice">{b.inEnglish}</p>}
          {renderMarkdown(a.body, lang, "art-first")}
        </article>

        <aside className="art-aside">
          <div className="art-card">
            {oils.length > 0 ? (
              <>
                <p className="art-card-title">{t.inThisGuide}</p>
                <ul className="art-oils">
                  {oils.map((p) => (
                    <li key={p.slug} style={{ "--c": p.tint } as React.CSSProperties}>
                      <Link href={localize(`/oils/${p.slug}`, lang)}>
                        <span className="art-oil-img">
                          <Image src={`/hero/oils/${p.slug.replace(/-oil$/, "")}.webp`} alt="" width={30} height={100} sizes="30px" />
                        </span>
                        <span>
                          <b>{p.name}</b>
                          <small lang="te">{p.nameTe}</small>
                        </span>
                        <Icon name="arrow" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Link className="link-arrow" href={localize("/how-its-made", lang)}>
                {t.howMade}
              </Link>
            )}
            <Link className="btn btn-primary art-shop" href={localize("/shop", lang)}>
              {t.shop}
            </Link>
            {/* The message names the article, so enquiries can be counted per post in WhatsApp. */}
            <a className="btn btn-wa art-shop" href={waLink(SITE.whatsapp, t.waText(a.title))} rel="noopener">
              {t.wa}
            </a>
          </div>
        </aside>
      </div>

      {a.slug === "rotate-the-seed" && (
        <section className="section art-extra" aria-labelledby="plan-title">
          <div className="wrap art-plan">
            <div className="art-plan-head">
              <h2 id="plan-title">{t.plan}</h2>
              <p className="lede">{t.planLede}</p>
            </div>
            <RotationPlan products={products} lang={lang} />
            <figure className="art-reel">
              <div className="video-frame">
                <video controls preload="none" poster="/img/founder_frame.jpg">
                  <source src="/video/rotate-the-seed.mp4" type="video/mp4" />
                </video>
              </div>
              <figcaption>{t.reel}</figcaption>
            </figure>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="section" aria-labelledby="more-title">
          <div className="wrap">
            <h2 id="more-title" className="art-more-title">
              {t.more}
            </h2>
            <div className="art-more">
              {others.map((o) => (
                <Link key={o.slug} className="art-next" href={localize(`/blog/${o.slug}`, lang)}>
                  <span className="eyebrow">{b.eyebrow}</span>
                  <b>{o.title}</b>
                  <span className="muted">{o.summary}</span>
                  <span className="link-arrow">{t.read}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <JsonLd data={articleLd(a, localize(`/blog/${a.slug}`, lang))} />
      {faqs.length > 0 && <JsonLd data={faqLd(faqs, lang)} />}
    </>
  );
}
