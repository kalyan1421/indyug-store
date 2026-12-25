import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/FaqList";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { PinChecker } from "@/components/store/PinChecker";
import { areas, areasFor } from "@/i18n/areas";
import { pages } from "@/i18n/pages";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, INDEXED_AREAS, MAPS_URL } from "@/lib/content";
import { langOf, localize } from "@/lib/i18n";
import { faqLd, localBusinessLd, pageMeta } from "@/lib/seo";
import { freeDeliveryRule } from "@/lib/sizes";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

// Local SEO pages: /cold-pressed-oil-lb-nagar, /cold-pressed-oil-dilsukhnagar, ... (and /te/... in Telugu)

export function generateStaticParams() {
  return AREA_PAGES.map((a) => ({ area: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[area]">): Promise<Metadata> {
  const { area } = await params;
  const lang = await langOf(params);
  const t = areas[lang];
  const a = areasFor(lang).find((x) => x.slug === area);
  if (!a) return {};
  return {
    title: { absolute: a.metaTitle ?? (a.hub ? t.metaHub : t.metaTitle(a.area)) },
    description: a.metaDesc ?? t.metaDesc(a.area, a.pins, a.km),
    ...pageMeta(`/${a.slug}`, lang),
    ...(INDEXED_AREAS.has(a.slug) ? {} : { robots: { index: false, follow: true } }), // see INDEXED_AREAS
  };
}

export default async function AreaPage({ params }: PageProps<"/[lang]/[area]">) {
  const { area } = await params;
  const lang = await langOf(params);
  const t = areas[lang];
  const all = areasFor(lang);
  const a = all.find((x) => x.slug === area);
  if (!a) notFound();
  const { products, zones, settings } = await getCatalog(lang);
  const home = { name: t.home, href: localize("/", lang) };
  const hub = all.find((x) => x.hub);
  const crumbs = a.hub || a.city
    ? [home, { name: a.area }]
    : [home, { name: t.areas, href: localize(`/${hub?.slug ?? "cold-pressed-oil-lb-nagar"}`, lang) }, { name: a.area }];

  return (
    <>
      <Crumbs items={crumbs} lang={lang} />
      <div className="wrap page-head">
        <p className="eyebrow">{a.eyebrow ?? t.eyebrow(a.pins, a.km)}</p>
        <h1>{t.title(a.area)}</h1>
        <p className="lede">{a.intro}</p>
      </div>
      <div className="wrap" style={{ display: "grid", gap: 48, paddingBottom: 72 }}>
        <div className="cta-band" style={{ alignItems: "start" }}>
          <div className="prose">
            <p>{a.note}</p>
            <p>{t.pay(freeDeliveryRule(settings, lang))}</p>
            {(a.hub || a.city) && (
              <div className="card">
                <h2 style={{ fontSize: "var(--fs-h3)" }}>{t.visit}</h2>
                <p>{SITE.address}</p>
                <p className="muted">{pages[lang].shared.hours}</p>
                <a className="link-arrow" href={MAPS_URL} rel="noopener">
                  {t.directions}
                </a>
              </div>
            )}
          </div>
          <div className="on-wood card" style={{ padding: 24 }}>
            <PinChecker />
          </div>
        </div>
        {a.sections?.length ? (
          <div className="prose">
            {a.sections.map((s, i) => (
              <section key={s.h ?? i}>
                {s.h && <h2>{s.h}</h2>}
                {s.p.map((para) => (
                  <p key={para.slice(0, 40)}>{para}</p>
                ))}
              </section>
            ))}
          </div>
        ) : null}
        <div>
          <h2 style={{ marginBottom: 24 }}>{t.popular(a.area)}</h2>
          <div className="oil-grid">
            {products.filter((p) => p.variants.length).slice(0, 4).map((p) => (
              <OilCard key={p.slug} product={p} lang={lang} />
            ))}
          </div>
        </div>
        {a.faqs?.length ? (
          <div>
            <h2 style={{ marginBottom: 16 }}>{t.faq(a.area)}</h2>
            <FaqList faqs={a.faqs} lang={lang} openFirst />
          </div>
        ) : null}
        <div className="prose">
          <h2>{t.also}</h2>
          <ul>
            {all
              .filter((x) => x.slug !== a.slug)
              .map((x) => (
                <li key={x.slug}>
                  <Link href={localize(`/${x.slug}`, lang)}>{x.area}</Link>
                </li>
              ))}
          </ul>
        </div>
      </div>
      <JsonLd data={a.faqs?.length ? [localBusinessLd(zones, lang), faqLd(a.faqs, lang)] : localBusinessLd(zones, lang)} />
    </>
  );
}
