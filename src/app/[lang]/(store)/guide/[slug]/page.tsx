import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { articlesFor, guide } from "@/i18n/guide";
import { ARTICLES } from "@/lib/content";
import { alternates, localize, type Locale } from "@/lib/i18n";
import { articleLd } from "@/lib/seo";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guide/[slug]">): Promise<Metadata> {
  const { slug, lang: l } = await params;
  const lang = l as Locale;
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
  const { slug, lang: l } = await params;
  const lang = l as Locale;
  const t = guide[lang];
  const a = articlesFor(lang).find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <>
      <Crumbs
        items={[{ name: t.home, href: localize("/", lang) }, { name: t.eyebrow, href: localize("/guide", lang) }, { name: a.title }]}
        lang={lang}
      />
      <article className="wrap" style={{ paddingBlock: "32px 72px" }}>
        <div className="prose">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 style={{ fontSize: "clamp(34px,4.6vw,54px)" }}>{a.title}</h1>
          <p className="lede">
            <b>{t.shortAnswer}</b> {a.summary}
          </p>
          {a.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <p>
            <Link className="btn btn-primary" href={localize("/shop", lang)}>
              {t.shop}
            </Link>
          </p>
        </div>
      </article>
      <JsonLd data={articleLd(a, localize(`/guide/${a.slug}`, lang))} />
    </>
  );
}
