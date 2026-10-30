import type { Metadata } from "next";
import Image from "next/image";
import { EnquiryForm } from "@/components/EnquiryForm";
import { PageBody, PageHead } from "@/components/PageHead";

export const metadata: Metadata = {
  title: { absolute: "Bulk Cold Pressed Oil, 15 L Tins, Hyderabad | INDYUG" },
  description: "15 L tins and regular supply of cold pressed oil for restaurants, sweet shops and caterers in Hyderabad. White label available.",
  alternates: { canonical: "/bulk-orders" },
};

export default function Bulk() {
  return (
    <>
      <PageHead
        eyebrow="Bulk & white label"
        title="Oil for kitchens that cook all day."
        lede="Restaurants, sweet shops, caterers, tiffin centres and function halls: tell us what you need and we'll call back with prices."
      />
      <PageBody>
        <div className="cards-3" data-reveal="stagger" style={{ marginBottom: 48 }}>
          <div className="card">
            <h3>15 L tins</h3>
            <p className="muted">Groundnut, sesame, safflower and mustard in 15 L tins, delivered on our own vehicles.</p>
          </div>
          <div className="card">
            <h3>Regular supply</h3>
            <p className="muted">Weekly or monthly standing orders with a fixed delivery day.</p>
          </div>
          <div className="card">
            <h3>White label</h3>
            <p className="muted">Your brand on our oil, 50 ml to 15 L. Minimum quantities on request.</p>
          </div>
        </div>
        <div className="story" style={{ alignItems: "start" }}>
          <div>
            <Image
              src="/img/tubs.jpg"
              alt="INDYUG 5 litre tubs of sesame, coconut, mustard, groundnut and safflower oil"
              width={1077}
              height={1400}
              style={{ borderRadius: 12 }}
              sizes="(min-width: 900px) 50vw, 100vw"
            />
          </div>
          <EnquiryForm
            kind="bulk"
            title="bulk enquiry"
            fields={[
              { name: "name", label: "Your name", required: true },
              { name: "phone", label: "Mobile number", type: "tel", required: true },
              { name: "business", label: "Business name" },
              { name: "type", label: "Business type", placeholder: "Restaurant, sweet shop, caterer…" },
              { name: "oils", label: "Oils you need" },
              { name: "volume", label: "Litres per month", inputMode: "numeric" },
            ]}
          />
        </div>
      </PageBody>
    </>
  );
}
