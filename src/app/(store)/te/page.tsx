import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { OilCard } from "@/components/store/OilCard";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { waLink } from "@/lib/format";

// Telugu home. Copy is a draft awaiting review by a native speaker.
export const metadata: Metadata = {
  title: { absolute: "హైదరాబాద్‌లో గానుగ నూనె | INDYUG" },
  description: "ఎల్.బి. నగర్‌లో ఆడించిన 10 రకాల నూనెలు. ఇంటికే డెలివరీ, క్యాష్ ఆన్ డెలివరీ & UPI.",
  alternates: { canonical: "/te", languages: { "en-IN": "/", "te-IN": "/te" } },
  openGraph: { locale: "te_IN" },
};

export default async function TeluguHome() {
  const { products } = await getCatalog();
  return (
    <div lang="te">
      <section className="hero">
        <div className="hero-bg" />
        <div className="wrap">
          <div className="hero-copy">
            <p className="eyebrow">100% దేశీ. 100% స్వచ్ఛం.</p>
            <h1 style={{ fontFamily: "var(--telugu)", fontWeight: 600, fontSize: "clamp(34px,5vw,60px)", lineHeight: 1.3 }}>
              మన ఊళ్లలో ఆడించినట్టే, గానుగ నూనె.
            </h1>
            <p className="lede">ఎల్.బి. నగర్‌లోని మా యూనిట్‌లో ఆడించిన 10 రకాల నూనెలు. రసాయనాలు లేవు, రిఫైనింగ్ లేదు. మా సిబ్బందే మీ ఇంటికి తెస్తారు.</p>
            <div className="hero-ctas">
              <Link className="btn btn-primary" href="/shop">
                నూనెలు చూడండి
              </Link>
              <a className="btn btn-wa" href={waLink(SITE.whatsapp)} rel="noopener">
                <Icon name="wa" /> వాట్సాప్‌లో ఆర్డర్
              </a>
            </div>
            <p className="notice" style={{ marginTop: 24 }} lang="en">
              Telugu copy is a draft awaiting review by a native speaker.
            </p>
          </div>
          <div className="hero-media">
            <div className="arch">
              <Image src="/video/hero-press.jpg" alt="గానుగలో నూనె ఆడించడం" width={540} height={862} preload fetchPriority="high" />
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <h2 style={{ fontFamily: "var(--telugu)", fontWeight: 600, marginBottom: 24 }}>మా 10 నూనెలు</h2>
          <div className="oil-grid" lang="en">
            {products.map((p) => (
              <OilCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
