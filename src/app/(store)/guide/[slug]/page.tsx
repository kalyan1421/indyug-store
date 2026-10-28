import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARTICLES } from "@/lib/content";
import { articleLd } from "@/lib/seo";


export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guide/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  return {
    title: { absolute: `${a.title} | INDYUG Oil Guide` },
    description: a.summary,
    alternates: { canonical: `/guide/${a.slug}` },
    openGraph: { type: "article" },
  };
}

export default async function Article({ params }: PageProps<"/guide/[slug]">) {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <>
      <Crumbs items={[{ name: "Home", href: "/" }, { name: "Oil guide", href: "/guide" }, { name: a.title }]} />
      <article className="wrap" style={{ paddingBlock: "32px 72px" }}>
        <div className="prose">
          <p className="eyebrow">Oil guide</p>
          <h1 style={{ fontSize: "clamp(34px,4.6vw,54px)" }}>{a.title}</h1>
          <p className="lede">
            <b>Short answer:</b> {a.summary}
          </p>
          {a.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <p>
            <Link className="btn btn-primary" href="/shop">
              Shop the oils
            </Link>
          </p>
        </div>
      </article>
      <JsonLd data={articleLd(a, `/guide/${a.slug}`)} />
    </>
  );
}
