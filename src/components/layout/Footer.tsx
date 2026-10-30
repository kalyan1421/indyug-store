import Image from "next/image";
import Link from "next/link";
import { CookieSettingsLink } from "@/components/Analytics";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { AREA_PAGES, MAPS_URL, SITE_EXTRA } from "@/lib/content";
import { fmtDate, waLink } from "@/lib/format";
import type { Batch, Product } from "@/lib/types";

// The footer reads top to bottom like the back of a bottle: the oils' colours as a band, an order strip
// with the latest pressing date, the brand and link columns, all ten bottles standing on a shelf
// (public/footer/bottles.webp), then a dark base with delivery areas and the legal line (store.css, "footer").

export function Footer({ products, latest }: { products: Product[]; latest?: Batch }) {
  return (
    <>
      <footer className="site-footer">
        <div className="foot-band" aria-hidden="true">
          {products.map((p) => (
            <i key={p.slug} style={{ background: p.tint }} />
          ))}
        </div>

        <div className="wrap foot-order" data-reveal="up">
          <div>
            {latest && (
              <p className="foot-pressed">
                <span className="dot" aria-hidden="true" /> Last pressed <b>{fmtDate(latest.pressedOn)}</b> · Batch {latest.code}
              </p>
            )}
            <h2 className="foot-order-title">Fresh oil, from our press to your door.</h2>
          </div>
          <div className="foot-ctas">
            <a className="btn btn-primary" href={waLink(SITE.whatsapp, "Hi INDYUG, I'd like to order")} rel="noopener">
              <Icon name="wa" /> Order on WhatsApp
            </a>
            <a className="btn btn-ghost" href={`tel:${SITE.phoneE164}`}>
              Call {SITE.phone}
            </a>
          </div>
        </div>

        <div className="wrap foot-main">
          <div className="foot-brand">
            <Link href="/" aria-label="INDYUG home" className="foot-logo">
              <Image src="/brand/indyug-logo.png" alt="INDYUG · 100% Desi 100% Pure · Cold Pressed Oils" width={989} height={624} sizes="220px" />
            </Link>
            <p>Wood and cold pressed oils from our own press in L.B. Nagar, Hyderabad. Batch-dated, delivered by our own team.</p>
            <ul className="foot-social">
              <li>
                <a href={SITE.instagram} rel="noopener" aria-label="INDYUG on Instagram">
                  <Icon name="instagram" />
                </a>
              </li>
              <li>
                <a href={SITE.facebook} rel="noopener" aria-label="INDYUG on Facebook">
                  <Icon name="facebook" />
                </a>
              </li>
              <li>
                <a href={waLink(SITE.whatsapp, "Hi INDYUG")} rel="noopener" aria-label="INDYUG on WhatsApp">
                  <Icon name="wa" />
                </a>
              </li>
            </ul>
          </div>

          <nav className="foot-col" aria-label="Shop and learn">
            <h2>Shop &amp; learn</h2>
            <ul>
              <li>
                <Link href="/shop">Shop all {products.length} oils</Link>
              </li>
              <li>
                <Link href="/guide">Oil guide</Link>
              </li>
              <li>
                <Link href="/how-its-made">How it&apos;s made</Link>
              </li>
              <li>
                <Link href="/our-story">Our story</Link>
              </li>
              <li>
                <Link href="/trace">Trace your bottle</Link>
              </li>
              <li>
                <Link href="/te" lang="te" hrefLang="te">
                  తెలుగు
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="foot-col" aria-label="Help and business">
            <h2>Help &amp; business</h2>
            <ul>
              <li>
                <Link href="/bulk-orders">Bulk &amp; white label</Link>
              </li>
              <li>
                <Link href="/grow-with-indyug">Become a reseller</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
              <li>
                <Link href="/faq">FAQ</Link>
              </li>
              <li>
                <Link href="/policies">Delivery &amp; returns</Link>
              </li>
              <li>
                <Link href="/account">Your account</Link>
              </li>
            </ul>
          </nav>

          <div className="foot-col">
            <h2>Visit the press</h2>
            <ul>
              <li>{SITE.address}</li>
              <li>
                {SITE_EXTRA.hours.split(" · ").map((h) => (
                  <span key={h} className="foot-line">
                    {h}
                  </span>
                ))}
              </li>
              <li>
                <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a> · {SITE_EXTRA.phone2}
              </li>
              <li>
                <a className="link-arrow" href={MAPS_URL} rel="noopener">
                  Get directions
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="foot-shelf" aria-hidden="true">
          <Image className="foot-bottles" data-reveal="up" src="/footer/bottles.webp" alt="" width={2000} height={700} sizes="(min-width: 1200px) 1080px, 100vw" />
        </div>

        <div className="foot-base">
          <div className="wrap">
            <p className="foot-areas">
              <span>We deliver to</span>{" "}
              {AREA_PAGES.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && " · "}
                  <Link href={`/${a.slug}`}>{a.area}</Link>
                </span>
              ))}
            </p>
            <div className="legal">
              <span>
                © 2026 {SITE.legal} · FSSAI Lic. {SITE.fssai}
              </span>
              <span>Incubated, guided and supported by the ABI unit, ICAR-Indian Institute of Oilseeds Research, Hyderabad</span>
              <CookieSettingsLink />
              <span>
                Website made by{" "}
                <a href="https://akvega.com" target="_blank" rel="noopener">
                  Akvega
                </a>
              </span>
            </div>
          </div>
        </div>
      </footer>
      <a className="wa-float" href={waLink(SITE.whatsapp, "Hi INDYUG, I'd like to order")} aria-label="Order on WhatsApp" rel="noopener">
        <Icon name="wa" />
      </a>
    </>
  );
}
