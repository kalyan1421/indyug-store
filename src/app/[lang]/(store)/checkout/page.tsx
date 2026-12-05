import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { checkout } from "@/i18n/checkout";
import { langOf, type Locale, localize } from "@/lib/i18n";
import { getCatalog } from "@/lib/catalog";
import { authEnabled, currentUser } from "@/lib/supabase/auth";
import { CheckoutForm } from "./CheckoutForm";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: checkout[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const lang = await langOf(params);
  const t = checkout[lang];
  // Online payment shows only when Razorpay keys are set (test keys until KYC is approved).
  const onlineAvailable = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lang={lang} />
      <div className="wrap">
        <ol className="ord-steps co-steps">
          {t.steps.map((label, n) => (
            <li key={label} className={n === 0 ? "done" : n === 1 ? "now" : undefined} aria-current={n === 1 ? "step" : undefined}>
              <span className="ord-dot" aria-hidden="true" />
              <span>{label}</span>
            </li>
          ))}
        </ol>
      </div>
      <Suspense fallback={<div className="wrap checkout" style={{ minHeight: 400 }} />}>
        <SignedInCheckout lang={lang} onlineAvailable={onlineAvailable} />
      </Suspense>
    </>
  );
}

/**
 * Guests can order with just name, mobile and address (unless the owner turned guest checkout off in the admin,
 * then they sign in first; the basket stays in this browser meanwhile). Signed-in shoppers get their details prefilled.
 */
async function SignedInCheckout({ lang, onlineAvailable }: { lang: Locale; onlineAvailable: boolean }) {
  if (authEnabled && (await getCatalog()).settings.guestCheckout === false && !(await currentUser())) {
    const here = localize("/checkout", lang);
    redirect(`${localize("/login", lang)}?next=${encodeURIComponent(here)}`);
  }
  return <CheckoutForm onlineAvailable={onlineAvailable} />;
}
