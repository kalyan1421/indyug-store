import type { Metadata } from "next";
import { FaqList } from "@/components/FaqList";
import { PageBody, PageHead } from "@/components/PageHead";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqsFor } from "@/i18n/faq";
import { pages } from "@/i18n/pages";
import { alternates, langOf } from "@/lib/i18n";
import { faqLd } from "@/lib/seo";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].faq;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, alternates: alternates("/faq", lang) };
}

export default async function Faq({ params }: PageProps<"/[lang]/faq">) {
  const lang = await langOf(params);
  const t = pages[lang].faq;
  const faqs = faqsFor(lang);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <div style={{ maxWidth: 860 }}>
          <FaqList faqs={faqs} lang={lang} />
        </div>
      </PageBody>
      <JsonLd data={faqLd(faqs)} />
    </>
  );
}
