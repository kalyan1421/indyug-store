import Image from "next/image";
import Link from "next/link";
import { CookieSettingsLink } from "@/components/Analytics";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { AREA_PAGES, MAPS_URL, SITE_EXTRA } from "@/lib/content";
import { fmtDate, waLink } from "@/lib/format";
import { common } from "@/i18n/common";
import { LangSwitch } from "./LangSwitch";
import { localize, type Locale } from "@/lib/i18n";
import type { Batch, Product } from "@/lib/types";
import { isOil } from "@/lib/categories";

// The footer reads top to bottom like the back of a bottle: the oils' colours as a band, an order strip
// with the latest pressing date, the brand and link columns, all ten bottles standing on a shelf
// (public/footer/bottles.webp), then a dark base with delivery areas and the legal line (store.css, "footer").

export function Footer({ products, latest, lang = "en" }: { products: Product[]; latest?: Batch; lang?: Locale }) {
  const t = common[lang];
  const h = (href: string) => localize(href, lang);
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
                <span className="dot" aria-hidden="true" /> {t.lastPressed} <b>{fmtDate(latest.pressedOn, lang)}</b> · {t.batch} {latest.code}
              </p>
            )}
            <h2 className="foot-order-title">{t.footTitle}</h2>
          </div>
          <div className="foot-ctas">
            <a className="btn btn-primary" href={waLink(SITE.whatsapp, t.orderMsg)} rel="noopener">
              <Icon name="wa" /> {t.orderWa}
            </a>
            <a className="btn btn-ghost" href={`tel:${SITE.phoneE164}`}>
              {t.call(SITE.phone)}
            </a>
          </div>
        </div>

        <div className="wrap foot-main">
          <div className="foot-brand">
            <Link href={h("/")} aria-label={t.logoHome} className="foot-logo">
              <Image src="/brand/indyug-logo.png" alt="INDYUG · 100% Desi 100% Pure · Cold Pressed Oils" width={989} height={624} sizes="220px" />
            </Link>
            <p>{t.footAbout}</p>
            <ul className="foot-social">
              <li>
                <a href={SITE.instagram} rel="noopener" aria-label={t.on("Instagram")}>
                  <Icon name="instagram" />
                </a>
              </li>
              <li>
                <a href={SITE.facebook} rel="noopener" aria-label={t.on("Facebook")}>
                  <Icon name="facebook" />
                </a>
              </li>
              <li>
                <a href={waLink(SITE.whatsapp, "Hi INDYUG")} rel="noopener" aria-label={t.on("WhatsApp")}>
                  <Icon name="wa" />
                </a>
              </li>
            </ul>
          </div>

          <nav className="foot-col" aria-label={t.shopLearn}>
            <h2>{t.shopLearn}</h2>
            <ul>
              <li>
                <Link href={h("/shop")}>{t.shopAllOils(products.filter(isOil).length)}</Link>
              </li>
              <li>
                <Link href={h("/guide")}>{t.oilGuide}</Link>
              </li>
              <li>
                <Link href={h("/blog")}>{t.blog}</Link>
              </li>
              <li>
                <Link href={h("/how-its-made")}>{t.howMade}</Link>
              </li>
              <li>
                <Link href={h("/our-story")}>{t.ourStory}</Link>
              </li>
              <li>
                <Link href={h("/trace")}>{t.traceBottle}</Link>
              </li>
              <li>
                <LangSwitch />
              </li>
            </ul>
          </nav>

          <nav className="foot-col" aria-label={t.helpBusiness}>
            <h2>{t.helpBusiness}</h2>
            <ul>
              <li>
                <Link href={h("/bulk-orders")}>{t.bulkWhite}</Link>
              </li>
              <li>
                <Link href={h("/grow-with-indyug")}>{t.reseller}</Link>
              </li>
              <li>
                <Link href={h("/contact")}>{t.contact}</Link>
              </li>
              <li>
                <Link href={h("/faq")}>{t.faq}</Link>
              </li>
              <li>
                <Link href={h("/policies")}>{t.deliveryReturns}</Link>
              </li>
              <li>
                <Link href={h("/account")}>{t.account}</Link>
              </li>
            </ul>
          </nav>

          <div className="foot-col">
            <h2>{t.visitPress}</h2>
            <ul>
              <li>{lang === "en" ? SITE.address : t.address}</li>
              <li>
                {(lang === "en" ? SITE_EXTRA.hours.split(" · ") : t.hours).map((line) => (
                  <span key={line} className="foot-line">
                    {line}
                  </span>
                ))}
              </li>
              <li>
                <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a> · {SITE_EXTRA.phone2}
              </li>
              <li>
                <a className="link-arrow" href={MAPS_URL} rel="noopener">
                  {t.directions}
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
              <span>{t.deliverTo}</span>{" "}
              {AREA_PAGES.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && " · "}
                  <Link href={h(`/${a.slug}`)}>{a.area}</Link>
                </span>
              ))}
            </p>
            <div className="legal">
              <span>
                © 2026 {SITE.legal} · FSSAI Lic. {SITE.fssai}
              </span>
              <span>{t.incubated}</span>
              <CookieSettingsLink />
              <span>
                {t.madeBy}{" "}
                <a href="https://akvega.com" target="_blank" rel="noopener">
                  Akvega
                </a>
              </span>
            </div>
          </div>
        </div>
      </footer>
      <a className="wa-float" href={waLink(SITE.whatsapp, t.orderMsg)} aria-label={t.orderWa} rel="noopener">
        <Icon name="wa" />
      </a>
    </>
  );
}
