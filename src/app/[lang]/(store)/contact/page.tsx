import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { PageBody, PageHead } from "@/components/PageHead";
import { JsonLd } from "@/components/seo/JsonLd";
import { PinChecker } from "@/components/store/PinChecker";
import { pages } from "@/i18n/pages";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { MAPS_URL, SITE_EXTRA } from "@/lib/content";
import { waLink } from "@/lib/format";
import { alternates, langOf } from "@/lib/i18n";
import { localBusinessLd } from "@/lib/seo";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].contact;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc(SITE.phone), alternates: alternates("/contact", lang) };
}

export default async function Contact({ params }: PageProps<"/[lang]/contact">) {
  const lang = await langOf(params);
  const t = pages[lang].contact;
  const { zones } = await getCatalog(lang);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <div className="cta-band" style={{ alignItems: "start" }}>
          <div className="cards-3" data-reveal="stagger" style={{ gridTemplateColumns: "1fr" }}>
            <div className="card">
              <h3>{t.callTitle}</h3>
              <p>
                <a href={`tel:${SITE.phoneE164}`} style={{ fontSize: 22, fontWeight: 700 }}>
                  {SITE.phone}
                </a>
                <br />
                {SITE_EXTRA.phone2}
              </p>
              <a className="btn btn-wa" href={waLink(SITE.whatsapp)} rel="noopener">
                <Icon name="wa" /> {t.whatsapp}
              </a>
            </div>
            <div className="card">
              <h3>{t.visitTitle}</h3>
              <p>{SITE.address}</p>
              <p className="muted">{pages[lang].shared.hours}</p>
              <a className="link-arrow" href={MAPS_URL} rel="noopener">
                {t.maps}
              </a>
            </div>
          </div>
          <div className="on-wood card" style={{ padding: 24 }}>
            <PinChecker />
          </div>
        </div>
      </PageBody>
      <JsonLd data={localBusinessLd(zones)} />
    </>
  );
}
