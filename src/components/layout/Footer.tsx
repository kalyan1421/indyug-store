import Image from "next/image";
import Link from "next/link";
import { CookieSettingsLink } from "@/components/Analytics";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { AREA_PAGES, SITE_EXTRA } from "@/lib/content";
import { waLink } from "@/lib/format";
import type { Product } from "@/lib/types";

export function Footer({ products }: { products: Product[] }) {
  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <div className="cols">
            <div>
              <div className="foot-logo">
                <Image src="/brand/indyug-logo.png" alt="INDYUG" width={160} height={101} />
              </div>
              <p style={{ marginTop: 16, maxWidth: "30ch" }}>
                {SITE.tagline} Cold pressed oils from Bairamalguda, Hyderabad.
              </p>
            </div>
            <div>
              <h2>Oils</h2>
              <ul>
                {products.slice(0, 6).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/oils/${p.slug}`}>{p.name}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/shop">All {products.length} oils</Link>
                </li>
              </ul>
            </div>
            <div>
              <h2>Delivery areas</h2>
              <ul>
                {AREA_PAGES.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/${a.slug}`}>{a.area}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>INDYUG</h2>
              <ul>
                <li>
                  <Link href="/our-story">Our story</Link>
                </li>
                <li>
                  <Link href="/how-its-made">How it&apos;s made</Link>
                </li>
                <li>
                  <Link href="/bulk-orders">Bulk &amp; white label</Link>
                </li>
                <li>
                  <Link href="/grow-with-indyug">Grow with INDYUG</Link>
                </li>
                <li>
                  <Link href="/faq">FAQ</Link>
                </li>
                <li>
                  <Link href="/policies">Delivery, returns &amp; privacy</Link>
                </li>
              </ul>
            </div>
            <div>
              <h2>Talk to us</h2>
              <ul>
                <li>
                  Call or WhatsApp
                  <br />
                  <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a> · {SITE_EXTRA.phone2}
                </li>
                <li>{SITE.address}</li>
                <li>{SITE_EXTRA.hours}</li>
                <li>
                  <a href={SITE.instagram} rel="noopener">
                    Instagram
                  </a>{" "}
                  ·{" "}
                  <a href={SITE.facebook} rel="noopener">
                    Facebook
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="legal">
            <span>
              © 2026 {SITE.legal} · FSSAI Lic. {SITE.fssai}
            </span>
            <span>Incubated, guided and supported by the ABI unit, ICAR-Indian Institute of Oilseeds Research, Hyderabad</span>
            <CookieSettingsLink />
          </div>
        </div>
      </footer>
      <a className="wa-float" href={waLink(SITE.whatsapp, "Hi INDYUG, I'd like to order")} aria-label="Order on WhatsApp" rel="noopener">
        <Icon name="wa" />
      </a>
      {process.env.NEXT_PUBLIC_PREVIEW_NOTE !== "off" && (
        <p className="preview-note" id="preview-note">
          Preview build: prices, pressing dates, delivery areas and the UPI ID are samples until INDYUG confirms them.
        </p>
      )}
    </>
  );
}
