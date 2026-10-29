import type { Metadata } from "next";
import { EnquiryForm } from "@/components/EnquiryForm";
import { PageBody, PageHead } from "@/components/PageHead";

export const metadata: Metadata = {
  title: { absolute: "Franchise & Reseller Opportunity | Grow with INDYUG" },
  description: "Become an INDYUG reseller, outlet or franchise partner in Telangana and Andhra Pradesh.",
  alternates: { canonical: "/grow-with-indyug" },
};

const MODELS = [
  ["Reseller", "Sell from your home or shop", "Stock a few oils and sell to your neighbours, apartment or customers."],
  ["Outlet", "An INDYUG counter", "A branded shelf or counter inside your store, supplied from L.B. Nagar."],
  ["Franchise", "Your own INDYUG store", "A full store with our brand, training and supply. Terms are being finalised."],
];

export default function Grow() {
  return (
    <>
      <PageHead
        eyebrow="Grow with INDYUG"
        title="Sell oil you'd cook with yourself."
        lede="Homemakers, shop owners and retired professionals across Telangana and Andhra Pradesh are welcome to apply."
      />
      <PageBody>
        <div className="cards-3" data-reveal="stagger" style={{ marginBottom: 48 }}>
          {MODELS.map(([e, h, p]) => (
            <div className="card" key={e}>
              <p className="eyebrow">{e}</p>
              <h3>{h}</h3>
              <p className="muted">{p}</p>
            </div>
          ))}
        </div>
        <div className="video-frame" style={{ aspectRatio: "9/16", maxWidth: 360, marginBottom: 48 }}>
          <video controls preload="none" poster="/img/founder_frame.jpg">
            <source src="/video/rotate-the-seed.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="notice" style={{ marginBottom: 24 }}>
          Investment, margins and support for each model will be shared on a call. We don&apos;t publish income promises.
        </p>
        <EnquiryForm
          kind="grow"
          title="I'd like to grow with INDYUG"
          fields={[
            { name: "name", label: "Your name", required: true },
            { name: "phone", label: "Mobile number", type: "tel", required: true },
            { name: "city", label: "Area or town" },
            { name: "model", label: "Interested in", placeholder: "Reseller, outlet or franchise" },
          ]}
        />
      </PageBody>
    </>
  );
}
