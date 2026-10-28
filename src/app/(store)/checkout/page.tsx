import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  // Online payment shows only when Razorpay keys are set (test keys until KYC is approved).
  const onlineAvailable = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  return (
    <>
      <PageHead eyebrow="Checkout" title="Where should we deliver?" />
      <CheckoutForm onlineAvailable={onlineAvailable} />
    </>
  );
}
