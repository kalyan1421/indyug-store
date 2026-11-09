import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { checkout } from "@/i18n/checkout";
import { langOf, type Locale, localize } from "@/lib/i18n";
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
      <Suspense fallback={<div className="wrap checkout" style={{ minHeight: 400 }} />}>
        <SignedInCheckout lang={lang} onlineAvailable={onlineAvailable} />
      </Suspense>
    </>
  );
}

/** Orders need an account (Google or email + password); the basket stays in this browser while they sign in. */
async function SignedInCheckout({ lang, onlineAvailable }: { lang: Locale; onlineAvailable: boolean }) {
  if (authEnabled && !(await currentUser())) {
    const here = localize("/checkout", lang);
    redirect(`${localize("/login", lang)}?next=${encodeURIComponent(here)}`);
  }
  return <CheckoutForm onlineAvailable={onlineAvailable} />;
}
