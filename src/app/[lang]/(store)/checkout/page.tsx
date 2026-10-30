import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { checkout } from "@/i18n/checkout";
import type { Locale } from "@/lib/i18n";
import { CheckoutForm } from "./CheckoutForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return { title: checkout[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const lang = (await params).lang as Locale;
  const t = checkout[lang];
  // Online payment shows only when Razorpay keys are set (test keys until KYC is approved).
  const onlineAvailable = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lang={lang} />
      <CheckoutForm onlineAvailable={onlineAvailable} />
    </>
  );
}
