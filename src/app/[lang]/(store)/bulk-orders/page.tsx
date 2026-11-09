import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Image from "next/image";
import { EnquiryForm } from "@/components/EnquiryForm";
import { PageBody, PageHead } from "@/components/PageHead";
import { pages } from "@/i18n/pages";
import { langOf } from "@/lib/i18n";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/bulk-orders">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].bulk;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/bulk-orders", lang) };
}

export default async function Bulk({ params }: PageProps<"/[lang]/bulk-orders">) {
  const lang = await langOf(params);
  const t = pages[lang].bulk;
  const f = t.fields;
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <div className="cards-3" data-reveal="stagger" style={{ marginBottom: 48 }}>
          {t.cards.map(([h, p]) => (
            <div className="card" key={h}>
              <h3>{h}</h3>
              <p className="muted">{p}</p>
            </div>
          ))}
        </div>
        <div className="story" style={{ alignItems: "start" }}>
          <div>
            <Image src="/img/tubs.jpg" alt={t.imageAlt} width={1077} height={1400} style={{ borderRadius: 12 }} sizes="(min-width: 900px) 50vw, 100vw" />
          </div>
          <EnquiryForm
            kind="bulk"
            title={t.formTitle}
            fields={[
              { name: "name", label: f.name, required: true },
              { name: "phone", label: f.phone, type: "tel", required: true },
              { name: "business", label: f.business },
              { name: "type", label: f.type, placeholder: f.typeHint },
              { name: "oils", label: f.oils },
              { name: "volume", label: f.volume, inputMode: "numeric" },
            ]}
          />
        </div>
      </PageBody>
    </>
  );
}
