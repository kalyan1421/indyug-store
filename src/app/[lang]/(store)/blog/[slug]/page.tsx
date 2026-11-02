import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { RotationPlan } from "@/components/RotationPlan";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { articlesFor, guide } from "@/i18n/guide";
import { getCatalog } from "@/lib/catalog";
import { ARTICLES, ROTATION } from "@/lib/content";
import { fmtDate } from "@/lib/format";
import { alternates, langOf, localize } from "@/lib/i18n";
import { articleLd } from "@/lib/seo";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

// An article reads as: a header with the short answer up front, the body beside a sticky aside (the oils it
// talks about, and the way to buy them), anything extra the article has (the rotation plan and Satish's reel),
// then the other articles.

/** The oils each article is about, shown in the aside. */
const ARTICLE_OILS: Record<string, string[]> = {
  "rotate-the-seed": ROTATION.map((r) => r.slug),
  "which-oil-for-deepam": ["sesame-oil"],
};

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guide/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lang = await langOf(params);
  const a = articlesFor(lang).find((x) => x.slug === slug);
  if (!a) return {};
  return {
    title: { absolute: guide[lang].articleMeta(a.title) },
    description: a.summary,
    alternates: alternates(`/guide/${a.slug}`, lang),
    openGraph: { type: "article" },
  };
}

export default async function Article({ params }: PageProps<"/[lang]/guide/[slug]">) {
  const { slug } = await params;
  const lang = await langOf(params);
  const t = guide[lang];
  const all = articlesFor(lang);
  const a = all.find((x) => x.slug === slug);
  if (!a) notFound();
  const { products } = await getCatalog(lang);
  const oils = (ARTICLE_OILS[a.slug] ?? []).map((s) => products.find((p) => p.slug === s)).filter((p) => p !== undefined);
  const words = [a.summary, ...a.paragraphs].join(" ").split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const others = all.filter((x) => x.slug !== a.slug);

  return (
    <>
      <header className="art-head">
        <Crumbs items={[{ name: t.home, href: "/" }, { name: t.eyebrow, href: "/guide" }, { name: a.title }]} lang={lang} />
        <div className="wrap art-head-inner" data-reveal="stagger">
          <p className="art-meta">
            <span className="eyebrow">{t.eyebrow}</span>
            <span>{t.minRead(minutes)}</span>
            <span>
              {t.updated} <time dateTime={a.published}>{fmtDate(a.published, lang)}</time>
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
        <article className="art-prose" lang={lang}>
          {a.paragraphs.map((p, i) => (
            <p key={p.slice(0, 24)} className={i === 0 ? "art-first" : undefined}>
              {p}
            </p>
          ))}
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
                <Link key={o.slug} className="art-next" href={localize(`/guide/${o.slug}`, lang)}>
                  <span className="eyebrow">{t.card}</span>
                  <b>{o.title}</b>
                  <span className="muted">{o.summary}</span>
                  <span className="link-arrow">{t.read}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <JsonLd data={articleLd(a, localize(`/guide/${a.slug}`, lang))} />
    </>
  );
}
