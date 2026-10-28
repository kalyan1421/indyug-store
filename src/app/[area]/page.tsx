import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { OilCard } from "@/components/store/OilCard";
import { PinChecker } from "@/components/store/PinChecker";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, MAPS_URL, SITE_EXTRA } from "@/lib/content";
import { localBusinessLd } from "@/lib/seo";
import { inr } from "@/lib/sizes";

// Local SEO pages: /cold-pressed-oil-lb-nagar, /cold-pressed-oil-dilsukhnagar, ...

export function generateStaticParams() {
  return AREA_PAGES.map((a) => ({ area: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[area]">): Promise<Metadata> {
  const { area } = await params;
  const a = AREA_PAGES.find((x) => x.slug === area);
  if (!a) return {};
  return {
    title: { absolute: a.hub ? "Cold Pressed Oil in L.B. Nagar, Hyderabad | INDYUG" : `Cold Pressed Oil Delivery in ${a.area} | INDYUG` },
    description: `Fresh cold pressed oils delivered to ${a.area} (${a.pins}) from our L.B. Nagar unit, ${a.km} away. COD & UPI.`,
    alternates: { canonical: `/${a.slug}` },
  };
}

export default async function AreaPage({ params }: PageProps<"/[area]">) {
  const { area } = await params;
  const a = AREA_PAGES.find((x) => x.slug === area);
  if (!a) notFound();
  const { products, zones, settings } = await getCatalog();
  const crumbs = a.hub
    ? [{ name: "Home", href: "/" }, { name: "L.B. Nagar" }]
    : [{ name: "Home", href: "/" }, { name: "Delivery areas", href: "/cold-pressed-oil-lb-nagar" }, { name: a.area }];

  return (
    <>
      <Crumbs items={crumbs} />
      <div className="wrap page-head">
        <p className="eyebrow">
          Delivery · {a.pins} · {a.km} from our unit
        </p>
        <h1>Cold pressed oil in {a.area}</h1>
        <p className="lede">{a.intro}</p>
      </div>
      <div className="wrap" style={{ display: "grid", gap: 48, paddingBottom: 72 }}>
        <div className="cta-band" style={{ alignItems: "start" }}>
          <div className="prose">
            <p>{a.note}</p>
            <p>Pay cash on delivery or online. Free delivery over {inr(settings.freeDeliveryOverPaise)}.</p>
            {a.hub && (
              <div className="card">
                <h2 style={{ fontSize: "var(--fs-h3)" }}>Visit the unit</h2>
                <p>{SITE.address}</p>
                <p className="muted">{SITE_EXTRA.hours}</p>
                <a className="link-arrow" href={MAPS_URL} rel="noopener">
                  Directions
                </a>
              </div>
            )}
          </div>
          <div className="on-wood card" style={{ padding: 24 }}>
            <PinChecker />
          </div>
        </div>
        <div>
          <h2 style={{ marginBottom: 24 }}>Most ordered in {a.area}</h2>
          <div className="oil-grid">
            {products.slice(0, 4).map((p) => (
              <OilCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
        <div className="prose">
          <h2>We also deliver to</h2>
          <ul>
            {AREA_PAGES.filter((x) => x.slug !== a.slug).map((x) => (
              <li key={x.slug}>
                <Link href={`/${x.slug}`}>{x.area}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <JsonLd data={localBusinessLd(zones)} />
    </>
  );
}
