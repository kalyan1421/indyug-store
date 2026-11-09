import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { EnquiryForm } from "@/components/EnquiryForm";
import { PageBody, PageHead } from "@/components/PageHead";
import { pages } from "@/i18n/pages";
import { langOf } from "@/lib/i18n";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/grow-with-indyug">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].grow;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/grow-with-indyug", lang) };
}

export default async function Grow({ params }: PageProps<"/[lang]/grow-with-indyug">) {
  const lang = await langOf(params);
  const t = pages[lang].grow;
  const f = t.fields;
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <div className="cards-3" data-reveal="stagger" style={{ marginBottom: 48 }}>
          {t.models.map(([e, h, p]) => (
            <div className="card" key={e}>
              <p className="eyebrow">{e}</p>
              <h3>{h}</h3>
              <p className="muted">{p}</p>
            </div>
          ))}
        </div>
        <div className="video-frame" style={{ aspectRatio: "9/16", maxWidth: 360, marginBottom: 48 }}>
          <video controls preload="none" poster="/img/founder_frame.jpg">
            <source src="/video/rotate-the-seed.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="notice" style={{ marginBottom: 24 }}>
          {t.notice}
        </p>
        <EnquiryForm
          kind="grow"
          title={t.formTitle}
          fields={[
            { name: "name", label: f.name, required: true },
            { name: "phone", label: f.phone, type: "tel", required: true },
            { name: "city", label: f.city },
            { name: "model", label: f.model, placeholder: f.modelHint },
          ]}
        />
      </PageBody>
    </>
  );
}
