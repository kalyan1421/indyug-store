import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { PageBody, PageHead } from "@/components/PageHead";
import { blog, guide } from "@/i18n/guide";
import { getPosts } from "@/lib/blog";
import { getCatalog } from "@/lib/catalog";
import { langOf, localize } from "@/lib/i18n";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/guide">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = guide[lang];
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/guide", lang) };
}

export default async function Guide({ params }: PageProps<"/[lang]/guide">) {
  const lang = await langOf(params);
  const t = guide[lang];
  const [{ products }, posts] = await Promise.all([getCatalog(lang), getPosts(lang)]);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody style={{ display: "grid", gap: 48 }}>
        <div className="cards-3" data-reveal="stagger">
          {posts.slice(0, 3).map((a) => (
            <Link key={a.slug} className="card" href={localize(`/blog/${a.slug}`, lang)} style={{ textDecoration: "none", color: "inherit" }}>
              <p className="eyebrow">{t.card}</p>
              <h3>{a.title}</h3>
              <p className="muted">{a.summary}</p>
              <span className="link-arrow">{t.read}</span>
            </Link>
          ))}
        </div>
        {posts.length > 3 && (
          <Link className="link-arrow" href={localize("/blog", lang)}>
            {blog[lang].allPosts}
          </Link>
        )}
        <div className="prose" style={{ maxWidth: "none" }}>
          <h2>{t.tableTitle}</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>{t.colOil}</th>
                  <th>{t.colTe}</th>
                  <th>{t.colType}</th>
                  <th>{t.colBest}</th>
                </tr>
              </thead>
              <tbody>
                {products.filter((p) => p.use !== "other").map((p) => (
                  <tr key={p.slug}>
                    <td>
                      {p.variants.length ? <Link href={localize(`/oils/${p.slug}`, lang)}>{p.name}</Link> : p.name /* no page until it has a pack */}
                    </td>
                    <td lang="te">{p.nameTe}</td>
                    <td>{t.use[p.use]}</td>
                    <td>{p.uses[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageBody>
    </>
  );
}
