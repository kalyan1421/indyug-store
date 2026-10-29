import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHead } from "@/components/PageHead";
import { getCatalog } from "@/lib/catalog";
import { ARTICLES, USE_LABEL } from "@/lib/content";

export const metadata: Metadata = {
  title: { absolute: "Oil Guide: Cold Pressed Oil Explained | INDYUG" },
  description: "Plain answers about cold pressed oil: what it means, which oil for what, and how to rotate oils in a Telugu kitchen.",
  alternates: { canonical: "/guide" },
};

export default async function Guide() {
  const { products } = await getCatalog();
  return (
    <>
      <PageHead eyebrow="Oil guide" title="Know your oil." lede="Plain answers about pressing, cooking and choosing oil. No miracle claims." />
      <PageBody style={{ display: "grid", gap: 48 }}>
        <div className="cards-3" data-reveal="stagger">
          {ARTICLES.map((a) => (
            <Link key={a.slug} className="card" href={`/guide/${a.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
              <p className="eyebrow">Guide</p>
              <h3>{a.title}</h3>
              <p className="muted">{a.summary}</p>
              <span className="link-arrow">Read</span>
            </Link>
          ))}
        </div>
        <div className="prose" style={{ maxWidth: "none" }}>
          <h2>Which oil for what</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Oil</th>
                  <th>Telugu</th>
                  <th>Type</th>
                  <th>Best for</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.slug}>
                    <td>
                      <Link href={`/oils/${p.slug}`}>{p.name}</Link>
                    </td>
                    <td lang="te">{p.nameTe}</td>
                    <td>{USE_LABEL[p.use]}</td>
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
