"use client";

// Product page, "the label, blown up": the first screen is drenched in the oil's own label colour, its name
// is the headline (English name first on the English site, Telugu name first on the Telugu one), and the pack stands in a lit arch with its cap breaking out of the top. The pressing date is a
// rubber stamp on the arch, because freshness is the one thing this page has to prove. The buy card floats over the
// colour on wide screens and overlaps its foot on phones. Below: a "look closer" strip (3D, seeds, tub, sizes).

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { gaItem, rupees, track } from "@/lib/analytics";
import { Icon } from "@/components/Icon";
import { useHref, useLang } from "@/components/LangProvider";
import { useCart } from "@/components/store/CartProvider";
import { PinChecker } from "@/components/store/PinChecker";
import { gallerySlides } from "./gallery-data";
import { ProductGallery } from "./ProductGallery";
import { PackViewer, type OilMeta } from "@/components/three/PackViewer";
import { SITE } from "@/lib/brand";
import { useLabelFor } from "@/i18n/common";
import { product as dict } from "@/i18n/product";
import { waLink } from "@/lib/format";
import { defaultSize, heroCutout, imageNote, packImage } from "@/lib/images";
import { MAX_QTY } from "@/lib/pricing";
import { inr, PACK_SIZES, perLitrePaise, perUnit } from "@/lib/sizes";
import type { Batch, PackSize, Product } from "@/lib/types";

/** `pressedLabel`: the batch date formatted on the server, so Telugu dates can't differ between server and browser. */
export function ProductMain({ product, batch, pressedLabel, oils, crumbs }: { product: Product; batch: Batch | null; pressedLabel: string | null; oils: OilMeta[]; crumbs: ReactNode }) {
  const { add, catalog } = useCart();
  const lang = useLang();
  const href = useHref();
  const t = dict[lang].main;
  const te = lang === "te";
  const name = te ? product.nameTe : product.name;
  const [size, setSize] = useState<PackSize>(defaultSize(product));
  const [qty, setQty] = useState(1);
  const [slosh, setSlosh] = useState(0);
  const [barOn, setBarOn] = useState(false);
  const buyRow = useRef<HTMLDivElement>(null);
  const v = product.variants.find((x) => x.size === size)!;
  const best = product.variants.length > 2 ? product.variants.reduce((a, b) => (perLitrePaise(b.pricePaise, b.size) < perLitrePaise(a.pricePaise, a.size) ? b : a)).size : null;
  const save = v.mrpPaise - v.pricePaise;
  const soldOut = v.stock === 0;
  const bundle = [...catalog.bundles].sort((a, b) => a.minQty - b.minQty)[0];
  const tint = { "--c": product.tint } as React.CSSProperties;
  const label = t.packLabel(name);
  const alt = t.alt(product.method, name, PACK_SIZES[size].label);
  const cutout = heroCutout(product, size);
  // "26 Oct 2026" → stamp lines "26 Oct" / "2026"
  const pressed = batch ? pressedLabel : null;
  const [stampDay, stampYear] = pressed ? [pressed.replace(/\s\d{4}$/, ""), pressed.slice(-4)] : ["", ""];

  const addToBasket = (e: React.MouseEvent<HTMLButtonElement>) => {
    add(product.slug, size, qty, e.currentTarget);
    setSlosh((n) => n + 1);
  };

  // Phones: the bar is up whenever the buy row is off screen, above or below, so price and Add stay at the thumb
  // from the first screen (the hero is mostly the name and the pack there). Wide screens hide the bar in CSS.
  useEffect(() => {
    const row = buyRow.current;
    if (!row) return;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting));
    io.observe(row);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const d = product.variants.find((x) => x.size === defaultSize(product))!;
    track("view_item", { currency: "INR", value: rupees(d.pricePaise), items: [gaItem(product.slug, product.name, d.size, d.pricePaise)] });
  }, [product]);

  return (
    <>
      <section className="pdp-hero" style={tint} aria-labelledby="pdp-title">
        <div className="wrap ph-in">
          {crumbs}
          <div className="ph-copy">
            {/* the page's language leads; the other name sits under it (both stay) */}
            {te ? (
              <h1 id="pdp-title">
                <span className="ph-en ph-lead-te" lang="te">
                  {product.nameTe}
                </span>{" "}
                <span className="ph-te ph-sub-en" lang="en">
                  {product.name}
                </span>
              </h1>
            ) : (
              <h1 id="pdp-title">
                <span className="ph-en">{product.name}</span>{" "}
                <span className="ph-te" lang="te">
                  {product.nameTe}
                </span>
              </h1>
            )}
            <p className="ph-sub">
              {[product.nameRoman, product.method, useLabelFor(product.use, lang)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <p className="ph-blurb">{product.blurb}</p>

          <div className="ph-stage">
            {/* the key makes a new pack rise into the arch when the size changes */}
            <div className={`ph-pack${cutout ? "" : " is-framed"}`} key={size}>
              <Image src={cutout ?? packImage(product, size)} alt={alt} width={cutout ? 641 : 1024} height={cutout ? 1100 : 1536} sizes="(min-width: 1200px) 30vw, (min-width: 900px) 40vw, 80vw" preload fetchPriority="high" />
            </div>
            {batch && (
              <Link className="ph-stamp" href={href(`/trace#${batch.code}`)} aria-label={t.stampLabel(pressed ?? "", batch.code)}>
                <small>{t.pressedOn}</small>
                <b>{stampDay}</b>
                <small>
                  {stampYear} · {batch.code}
                </small>
              </Link>
            )}
            <p className="ph-note">{imageNote(product, size, lang)}</p>
          </div>

          <div className="buy buy-card">
            <div className="price-row">
              <span className="price">{inr(v.pricePaise)}</span>
              {save > 0 && <s>{inr(v.mrpPaise)}</s>}
              {save > 0 && <span className="save">{t.save(inr(save))}</span>}
              <span className="price-sub">{perUnit(v.pricePaise, size)}</span>
            </div>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="sr-only">{t.packSize}</legend>
              <div className="pack-tiles">
                {product.variants.map((x) => (
                  <span key={x.size} style={{ display: "contents" }}>
                    <input type="radio" name="size" id={`s-${x.size}`} value={x.size} checked={size === x.size} onChange={() => setSize(x.size)} />
                    <label htmlFor={`s-${x.size}`}>
                      {best === x.size && <span className="best">{t.best}</span>}
                      <b>{PACK_SIZES[x.size].label}</b>
                      <span className="pp">{inr(x.pricePaise)}</span>
                      <small>{x.stock === 0 ? t.soldOut : perUnit(x.pricePaise, x.size)}</small>
                    </label>
                  </span>
                ))}
              </div>
            </fieldset>
            <div className="buy-row" ref={buyRow}>
              <div className="qty" aria-label={t.quantity}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t.less}>
                  −
                </button>
                <output aria-live="polite">{qty}</output>
                <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label={t.more}>
                  +
                </button>
              </div>
              <button className="btn btn-primary" type="button" disabled={soldOut} onClick={addToBasket}>
                <Icon name="cart" /> {soldOut ? t.soldOut : t.add}
              </button>
            </div>
            <p className="buy-alt">
              {bundle && (
                <span>
                  {t.bundle(bundle.minQty, bundle.pct)}
                </span>
              )}
              <a className="wa-link" href={waLink(SITE.whatsapp, t.waText(qty, name, PACK_SIZES[size].label))} rel="noopener">
                <Icon name="wa" /> {t.whatsapp}
              </a>
            </p>
            <ul className="assure">
              {(["therm", "truck", "cash", "shield"] as const).map((icon, i) => (
                <li key={icon}>
                  <Icon name={icon} /> {t.assure[i]}
                </li>
              ))}
            </ul>
            <PinChecker variant="inline" />
          </div>
        </div>
      </section>

      <section className="wrap look-closer" aria-label={t.lookCloser}>
        <PackViewer slug={product.slug} size={size} oils={oils} pressedOn={pressed ? pressed.toUpperCase() : null} sloshKey={slosh} label={label}>
          <div className="oil-frame shot viewer-fallback" style={tint}>
            <Image src={packImage(product, size, true)} alt="" width={520} height={780} sizes="(min-width: 900px) 25vw, 60vw" />
          </div>
        </PackViewer>
        <figure className="oil-frame seed" style={tint}>
          <Image src={`/seeds/${product.slug.replace("-oil", "")}.webp`} alt={t.seedAlt(te ? product.nameTe.replace(/\s*నూనె$/, "") : product.name.replace(" Oil", ""))} width={800} height={800} sizes="(min-width: 900px) 320px, 60vw" />
          <figcaption>{t.seed}</figcaption>
        </figure>
        {product.variants.some((x) => x.size === "5l") && (
          <button type="button" className="oil-frame" style={tint} onClick={() => setSize("5l")}>
            <Image src={packImage(product, "5l", true)} alt="" width={520} height={780} sizes="(min-width: 900px) 25vw, 60vw" />
            <span className="lc-cap">{t.tub}</span>
          </button>
        )}
        {/* the photo is of groundnut bottles, so it only belongs on groundnut's page */}
        {product.slug === "groundnut-oil" && (
          <figure className="oil-frame" style={tint}>
            <Image src="/img/pack_sizes_groundnut.jpg" alt={t.sizesAlt} width={1053} height={1400} sizes="(min-width: 900px) 25vw, 60vw" />
            <figcaption>{t.sizes}</figcaption>
          </figure>
        )}
      </section>

      {gallerySlides(product.slug, lang).length > 0 && (
        <ProductGallery slides={gallerySlides(product.slug, lang)} label={t.galleryTitle} prev={t.galleryPrev} next={t.galleryNext} />
      )}

      {/* phones: while the add button is off screen, the pack and price stay at the thumb with their own add button */}
      <div className={`buy-bar${barOn ? " on" : ""}`} aria-hidden={!barOn}>
        <p>
          <b>
            {te ? product.nameTe : product.name.replace(/ Oil$/, "")} · {PACK_SIZES[size].label}
          </b>
          <span>{inr(v.pricePaise * qty)}</span>
        </p>
        <button className="btn btn-primary" type="button" disabled={soldOut} onClick={addToBasket} tabIndex={barOn ? undefined : -1}>
          <Icon name="cart" /> {soldOut ? t.soldOut : t.addShort}
        </button>
      </div>
    </>
  );
}
