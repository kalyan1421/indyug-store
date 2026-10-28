import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { SITE } from "@/lib/brand";

// Placeholder home for M0. The 3D hero story and sections arrive in M2.
export default function Home() {
  return (
    <main className="section">
      <div className="wrap stack" style={{ "--gap": "var(--s5)" } as React.CSSProperties}>
        <Image src="/brand/indyug-logo.png" alt={SITE.name} width={240} height={151} priority />
        <p className="eyebrow">Cold pressed in L.B. Nagar, Hyderabad</p>
        <h1>
          Oil pressed this week, <span style={{ color: "var(--gold-deep)" }}>not last year.</span>
        </h1>
        <p className="lede">The new INDYUG store is being built. Order on WhatsApp in the meantime.</p>
        <div style={{ display: "flex", gap: "var(--s3)", flexWrap: "wrap" }}>
          <Button variant="whatsapp" href={`https://wa.me/${SITE.whatsapp}`}>
            Order on WhatsApp
          </Button>
          <Button variant="ghost" href="/design-system">
            Design system
          </Button>
        </div>
      </div>
    </main>
  );
}
