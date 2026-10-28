import type { Metadata } from "next";
import { PageBody, PageHead } from "@/components/PageHead";
import { getCatalog } from "@/lib/catalog";
import { inr } from "@/lib/sizes";

export const metadata: Metadata = {
  title: { absolute: "Delivery, Returns & Privacy | INDYUG" },
  description: "INDYUG delivery, returns, payment and privacy policies.",
  alternates: { canonical: "/policies" },
};

export default async function Policies() {
  const { settings } = await getCatalog();
  return (
    <>
      <PageHead eyebrow="Policies" title="Delivery, returns and privacy." lede="The short version of how ordering works." />
      <PageBody>
        <p className="notice" style={{ marginBottom: 24 }}>
          Draft wording. INDYUG needs to confirm these terms before launch.
        </p>
        <div className="prose">
          <h2 id="delivery">Delivery</h2>
          <p>
            Our own team delivers to the pincodes listed at checkout. Delivery is free on orders over {inr(settings.freeDeliveryOverPaise)}; below
            that a small fee applies by area. Orders placed before 1 pm usually arrive the same day in L.B. Nagar and nearby areas.
          </p>
          <h2 id="returns">Returns and replacements</h2>
          <p>
            If a bottle arrives damaged, leaking or wrong, tell us within 48 hours on WhatsApp with a photo and we will replace it. Opened oil
            cannot be returned for taste reasons, but we&apos;ll always talk it through.
          </p>
          <h2 id="payment">Payment</h2>
          <p>
            Cash on delivery up to {inr(settings.codLimitPaise)}, or pay online by UPI, card or netbanking through Razorpay. Online orders are
            confirmed automatically once the payment goes through.
          </p>
          <h2 id="privacy">Privacy</h2>
          <p>
            We use your name, phone and address only to deliver your order and to contact you about it. We don&apos;t sell or share your
            details.
          </p>
          <h2 id="terms">Terms</h2>
          <p>Prices include GST where applicable. Product descriptions are about food and traditional use, not medical advice.</p>
        </div>
      </PageBody>
    </>
  );
}
