import Image from "next/image";
import Link from "next/link";
import { CookieSettingsLink } from "@/components/Analytics";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { AREA_PAGES, SITE_EXTRA } from "@/lib/content";
import { fmtDate, waLink } from "@/lib/format";
import type { Batch, Product } from "@/lib/types";

// The footer is laid out like a bottle label, built around the logo: the oils' colours run as a band
// along the top, the logo sits in the arched label frame in the middle, and the links sit either side
// of it like a label's side panels (store.css, "footer"). Behind it, all ten bottles stand in a row
// along the bottom like a shelf, each with its own seeds (public/footer/bottles.webp, cut from the
// product photos).

export function Footer({ products, latest }: { products: Product[]; latest?: Batch }) {
  return (
    <>
      <footer className="site-footer">
        <div className="foot-band" aria-hidden="true">
          {products.map((p) => (
            <i key={p.slug} style={{ background: p.tint }} />
          ))}
        </div>

        <div className="foot-stage">
          <div className="foot-scene" aria-hidden="true">
            <Image
              className="foot-bottles"
              data-reveal="up"
              src="/footer/bottles.webp"
              alt=""
              width={2000}
              height={700}
              sizes="(min-width: 1500px) 1400px, 100vw"
            />
          </div>
          <div className="wrap foot-label">
            <nav className="foot-side foot-left" aria-label="Quick links">
              <div>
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
              </div>
              <div>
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
              </div>
            </nav>

            <div className="foot-centre" data-reveal="up">
              <Link className="foot-arch" href="/" aria-label="INDYUG home">
                <Image
                  src="/brand/indyug-logo.png"
                  alt="INDYUG · 100% Desi 100% Pure · Cold Pressed Oils"
                  width={989}
                  height={624}
                  sizes="(min-width: 900px) 300px, 60vw"
                />
              </Link>
              {latest && (
                <p className="foot-pressed">
                  Last pressed <b>{fmtDate(latest.pressedOn)}</b> · Batch {latest.code}
                </p>
              )}
              <div className="foot-ctas">
                <a className="btn btn-primary" href={waLink(SITE.whatsapp, "Hi INDYUG, I'd like to order")} rel="noopener">
                  <Icon name="wa" /> Order on WhatsApp
                </a>
                <a className="btn btn-ghost" href={`tel:${SITE.phoneE164}`}>
                  Call {SITE.phone}
                </a>
              </div>
            </div>

            <div className="foot-side foot-right">
              <div>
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
                </ul>
              </div>
              <div>
                <h2>Follow us</h2>
                <ul className="foot-social">
                  <li>
                    <a href={SITE.instagram} rel="noopener" aria-label="INDYUG on Instagram">
                      <Icon name="instagram" />
                      <span>@indyugcoldpressedoils</span>
                    </a>
                  </li>
                  <li>
                    <a href={SITE.facebook} rel="noopener" aria-label="INDYUG on Facebook">
                      <Icon name="facebook" />
                      <span>/Indyug</span>
                    </a>
                  </li>
                  <li>
                    <a href={waLink(SITE.whatsapp, "Hi INDYUG")} rel="noopener" aria-label="INDYUG on WhatsApp">
                      <Icon name="wa" />
                      <span>{SITE.phone}</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="wrap foot-rows">
          <p className="foot-areas">
            <span>We deliver to</span>{" "}
            {AREA_PAGES.map((a, i) => (
              <span key={a.slug}>
                {i > 0 && " · "}
                <Link href={`/${a.slug}`}>{a.area}</Link>
              </span>
            ))}
          </p>
        </div>

        <div className="wrap legal">
          <span>
            © 2026 {SITE.legal} · FSSAI Lic. {SITE.fssai}
          </span>
          <span>Incubated, guided and supported by the ABI unit, ICAR-Indian Institute of Oilseeds Research, Hyderabad</span>
          <CookieSettingsLink />
        </div>
      </footer>
      <a className="wa-float" href={waLink(SITE.whatsapp, "Hi INDYUG, I'd like to order")} aria-label="Order on WhatsApp" rel="noopener">
        <Icon name="wa" />
      </a>
    </>
  );
}
