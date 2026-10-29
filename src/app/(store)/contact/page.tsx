import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { PageBody, PageHead } from "@/components/PageHead";
import { JsonLd } from "@/components/seo/JsonLd";
import { PinChecker } from "@/components/store/PinChecker";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { MAPS_URL, SITE_EXTRA } from "@/lib/content";
import { waLink } from "@/lib/format";
import { localBusinessLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Contact INDYUG | Cold Pressed Oil, L.B. Nagar, Hyderabad" },
  description: `Call or WhatsApp ${SITE.phone}. Visit our unit in Bairamalguda, L.B. Nagar, Hyderabad.`,
  alternates: { canonical: "/contact" },
};

export default async function Contact() {
  const { zones } = await getCatalog();
  return (
    <>
      <PageHead eyebrow="Contact" title="Talk to a person, not a form." lede="Call, WhatsApp or drop by the unit." />
      <PageBody>
        <div className="cta-band" style={{ alignItems: "start" }}>
          <div className="cards-3" data-reveal="stagger" style={{ gridTemplateColumns: "1fr" }}>
            <div className="card">
              <h3>Call or WhatsApp</h3>
              <p>
                <a href={`tel:${SITE.phoneE164}`} style={{ fontSize: 22, fontWeight: 700 }}>
                  {SITE.phone}
                </a>
                <br />
                {SITE_EXTRA.phone2}
              </p>
              <a className="btn btn-wa" href={waLink(SITE.whatsapp)} rel="noopener">
                <Icon name="wa" /> WhatsApp us
              </a>
            </div>
            <div className="card">
              <h3>Visit the unit</h3>
              <p>{SITE.address}</p>
              <p className="muted">{SITE_EXTRA.hours}</p>
              <a className="link-arrow" href={MAPS_URL} rel="noopener">
                Open in Google Maps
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
