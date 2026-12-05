import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { blogLd, pageMeta } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { PageBody, PageHead } from "@/components/PageHead";
import { blog } from "@/i18n/guide";
import { getPosts } from "@/lib/blog";
import { fmtDate } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = blog[lang];
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/blog", lang) };
}

export default async function Blog({ params }: PageProps<"/[lang]/blog">) {
  const lang = await langOf(params);
  const t = blog[lang];
  const posts = await getPosts(lang);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        {posts.length ? (
          <div className="cards-3" data-reveal="stagger">
            {posts.map((p) => (
              <Link key={p.slug} className="card blog-card" href={localize(`/blog/${p.slug}`, lang)} style={{ textDecoration: "none", color: "inherit" }}>
                {p.cover && <Image src={p.cover} alt="" width={640} height={360} sizes="(min-width: 900px) 33vw, 100vw" className="blog-cover" />}
                <p className="eyebrow">
                  <time dateTime={p.publishedAt}>{fmtDate(p.publishedAt.slice(0, 10), lang)}</time>
                </p>
                <h2 style={{ fontSize: 22 }}>{p.title}</h2>
                <p className="muted">{p.summary}</p>
                <span className="link-arrow">{t.read}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">{t.empty}</p>
        )}
      </PageBody>
      <JsonLd data={blogLd(posts, lang)} />
    </>
  );
}
