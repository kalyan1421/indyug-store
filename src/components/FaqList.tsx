import type { Faq } from "@/lib/content";
import type { Locale } from "@/lib/i18n";

/** Callers pass FAQs already in the page language (faqsFor(lang) in i18n/faq); `lang` is accepted for symmetry. */
export function FaqList({ faqs, openFirst = false }: { faqs: Faq[]; openFirst?: boolean; lang?: Locale }) {
  return (
    <>
      {faqs.map((f, i) => (
        <details className="faq" key={f.q} open={openFirst && i === 0}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </>
  );
}
