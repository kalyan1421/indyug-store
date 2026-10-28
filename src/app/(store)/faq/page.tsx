import type { Metadata } from "next";
import { FaqList } from "@/components/FaqList";
import { PageBody, PageHead } from "@/components/PageHead";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQS } from "@/lib/content";
import { faqLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "FAQ: Cold Pressed Oil, Delivery & Payment | INDYUG" },
  description: "Answers about cold pressed oil, storage, delivery areas, COD and UPI payment.",
  alternates: { canonical: "/faq" },
};

export default function Faq() {
  return (
    <>
      <PageHead eyebrow="FAQ" title="Questions, answered." lede="If yours isn't here, WhatsApp us." />
      <PageBody>
        <div style={{ maxWidth: 860 }}>
          <FaqList faqs={FAQS} />
        </div>
      </PageBody>
      <JsonLd data={faqLd(FAQS)} />
    </>
  );
}
