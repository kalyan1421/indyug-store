"use client";

// Product page, "the label, blown up": the first screen is drenched in the oil's own label colour, its name
// is the headline (English name first on the English site, Telugu name first on the Telugu one), and the pack stands in
// a lit arch with its cap breaking out of the top. The pressing date is a rubber stamp on the arch, because freshness is
// the one thing this page has to prove. Two columns on wide screens: every picture on the left (ProductGallery), and
// everything needed to buy on the right. Below: the seed, what to cook with the oil and what to expect from it.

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
import { defaultSize, imageNote, packCutout, packImage } from "@/lib/images";
import { MAX_QTY } from "@/lib/pricing";
import { inr, PACK_SIZES, perLitrePaise, perUnit } from "@/lib/sizes";
import type { Batch, PackSize, Product } from "@/lib/types";

/** `pressedLabel`: the batch date formatted on the server, so Telugu dates can't differ between server and browser. */
export function ProductMain({ product, batch, pressedLabel, oils, crumbs }: { product: Product; batch: Batch | null; pressedLabel: string | null; oils: OilMeta[]; crumbs: ReactNode }) {
  const { add, catalog } = useCart();
  const lang = useLang();
  const href = useHref();
  const t = dict[lang].main;
  const k = dict[lang].kitchen;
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
  const isOil = product.use !== "other"; // how it cooks and smells: oils only, not other products
  const seedName = te ? product.nameTe.replace(/\s*నూనె$/, "") : product.name.replace(" Oil", "");
  // the set's own plain bottle on white (01-main) would repeat the pack in the arch
  const slides = gallerySlides(product.slug, lang).filter((s) => !s.src.includes("01-main"));
  const label = t.packLabel(name);
  const alt = t.alt(product.method, name, PACK_SIZES[size].label);
  const cutout = packCutout(product, size);
  const melt = !cutout || size === "5l"; // on white, so it is multiplied into the arch
  // "26 Oct 2026" → stamp lines "26 Oct" / "2026"
  const pressed = batch ? pressedLabel : null;
  const [stampDay, stampYear] = pressed ? [pressed.replace(/\s\d{4}$/, ""), pressed.slice(-4)] : ["", ""];

  const addToBasket = (e: React.MouseEvent<HTMLButtonElement>) => {
    add(product.slug, size, qty, e.currentTarget);
    setSlosh((n) => n + 1);
  };

  // The bar is up whenever the buy row is off screen, above or below, so price and Add stay in reach all the way down.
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

          <ProductGallery
            packKey={size}
            slides={slides}
            label={t.galleryTitle}
            prev={t.galleryPrev}
            next={t.galleryNext}
            packThumb={<Image src={cutout ?? packImage(product, size, true)} alt="" width={128} height={128} sizes="72px" className={melt ? "is-melted" : undefined} />}
            pack={
              <PackViewer slug={product.slug} size={size} oils={oils} pressedOn={pressed ? pressed.toUpperCase() : null} sloshKey={slosh} label={label}>
                <div className="ph-stage">
                  {/* the key makes a new pack rise into the arch when the size changes */}
                  <Image
                    key={size}
                    className={`ph-pack${melt ? " is-melted" : ""}${cutout ? "" : " is-photo"}`}
                    src={cutout ?? packImage(product, size)}
                    alt={alt}
                    width={1200}
                    height={1200}
                    sizes="(min-width: 900px) 50vw, 92vw"
                    preload
                    fetchPriority="high"
                  />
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
              </PackViewer>
            }
          />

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
            <PinChecker variant="inline" />
            <ul className="assure">
              {(["therm", "truck", "cash", "shield"] as const).map((icon, i) => (
                <li key={icon}>
                  <Icon name={icon} /> {t.assure[i]}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* the seed, what to cook with the oil and what to expect from it: oils only, not other products */}
      {isOil && (
        <section className="section pdp-look" style={tint} aria-label={k.label(name)}>
          <div className="wrap pl-grid">
            <figure className="oil-frame seed">
              <Image src={`/seeds/${product.slug.replace("-oil", "")}.webp`} alt={t.seedAlt(seedName)} width={800} height={800} sizes="(min-width: 900px) 30vw, 60vw" />
            </figure>
            <div className="pl-copy">
              {product.uses.length > 0 && (
                <div className="pl-uses">
                  <h2>{k.useFor}</h2>
                  <ul>
                    {product.uses.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                  {product.note && <p>{product.note}</p>}
                </div>
              )}
              <h2>{k.expect}</h2>
              <dl className="expect-list">
                <div>
                  <dt>{k.smell}</dt>
                  <dd>{k.smellText(seedName)}</dd>
                </div>
                <div>
                  <dt>{k.sediment}</dt>
                  <dd>{k.sedimentText}</dd>
                </div>
                <div>
                  <dt>{k.colour}</dt>
                  <dd>{k.colourText}</dd>
                </div>
                <div>
                  <dt>{k.damage}</dt>
                  <dd>{k.damageText}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      {/* while the add button is off screen, the pack and price stay in reach with their own add button */}
      <div className={`buy-bar${barOn ? " on" : ""}`} style={tint} aria-hidden={!barOn}>
        <Image src={cutout ?? packImage(product, size, true)} alt="" width={96} height={96} sizes="48px" className={melt ? "is-melted" : undefined} />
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
