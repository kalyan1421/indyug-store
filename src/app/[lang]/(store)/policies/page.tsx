import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PageBody, PageHead } from "@/components/PageHead";
import { pages } from "@/i18n/pages";
import { getCatalog } from "@/lib/catalog";
import { langOf } from "@/lib/i18n";
import { freeDeliveryRule, inr } from "@/lib/sizes";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/policies">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].policies;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/policies", lang) };
}

export default async function Policies({ params }: PageProps<"/[lang]/policies">) {
  const lang = await langOf(params);
  const t = pages[lang].policies;
  const { settings } = await getCatalog(lang);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <p className="notice" style={{ marginBottom: 24 }}>
          {t.draft}
        </p>
        <div className="prose">
          <h2 id="delivery">{t.deliveryH}</h2>
          <p>{t.delivery(freeDeliveryRule(settings, lang))}</p>
          <h2 id="returns">{t.returnsH}</h2>
          <p>{t.returns}</p>
          <h2 id="payment">{t.paymentH}</h2>
          <p>{t.payment(inr(settings.codLimitPaise))}</p>
          <h2 id="privacy">{t.privacyH}</h2>
          <p>{t.privacy}</p>
          <h2 id="terms">{t.termsH}</h2>
          <p>{t.terms}</p>
        </div>
      </PageBody>
    </>
  );
}
