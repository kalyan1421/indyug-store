"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { gaItem, rupees, track } from "@/lib/analytics";
import { Icon } from "@/components/Icon";
import { useCart } from "@/components/store/CartProvider";
import { PinChecker } from "@/components/store/PinChecker";
import { PackViewer, type OilMeta } from "@/components/three/PackViewer";
import { SITE } from "@/lib/brand";
import { USE_LABEL } from "@/lib/content";
import { fmtDate, waLink } from "@/lib/format";
import { defaultSize, imageNote, packImage } from "@/lib/images";
import { MAX_QTY } from "@/lib/pricing";
import { inr, PACK_SIZES, perLitrePaise } from "@/lib/sizes";
import type { Batch, PackSize, Product } from "@/lib/types";

export function ProductMain({ product, batch, oils }: { product: Product; batch: Batch | null; oils: OilMeta[] }) {
  const { add, catalog } = useCart();
  const [size, setSize] = useState<PackSize>(defaultSize(product));
  const [qty, setQty] = useState(1);
  const [slosh, setSlosh] = useState(0);
  const v = product.variants.find((x) => x.size === size)!;
  const best = product.variants.length > 2 ? product.variants.reduce((a, b) => (perLitrePaise(b.pricePaise, b.size) < perLitrePaise(a.pricePaise, a.size) ? b : a)).size : null;
  const save = v.mrpPaise - v.pricePaise;
  const soldOut = v.stock === 0;
  const bundle = [...catalog.bundles].sort((a, b) => a.minQty - b.minQty)[0];
  const tint = { "--c": product.tint } as React.CSSProperties;
  const label = `INDYUG ${product.name.toLowerCase()} pack`;

  useEffect(() => {
    const d = product.variants.find((x) => x.size === defaultSize(product))!;
    track("view_item", { currency: "INR", value: rupees(d.pricePaise), items: [gaItem(product.slug, product.name, d.size, d.pricePaise)] });
  }, [product]);

  return (
    <div className="wrap pdp" style={tint}>
      <div className="gallery">
        <PackViewer slug={product.slug} size={size} oils={oils} pressedOn={batch ? fmtDate(batch.pressedOn).toUpperCase() : null} sloshKey={slosh} label={label}>
          <div className="oil-frame shot viewer-fallback" style={tint}>
            <Image src={packImage(product, size)} alt={`INDYUG cold pressed ${product.name.toLowerCase()}, ${PACK_SIZES[size].label}`} width={1024} height={1536} sizes="(min-width: 900px) 50vw, 100vw" preload fetchPriority="high" />
          </div>
        </PackViewer>
        <p className="note-ai">{imageNote(product, size)}</p>
        <div className="thumbs">
          <div className="oil-frame seed" style={tint}>
            <Image src={`/seeds/${product.slug.replace("-oil", "")}.jpg`} alt={`${product.name.replace(" Oil", "")} seeds`} width={520} height={520} sizes="160px" />
          </div>
          {product.variants.some((x) => x.size === "5l") && (
            <button type="button" className="oil-frame" style={{ ...tint, padding: 0, border: 0, cursor: "pointer" }} onClick={() => setSize("5l")} aria-label="Show the 5 L tub">
              <Image src={packImage(product, "5l", true)} alt="" width={520} height={780} sizes="160px" />
            </button>
          )}
          <div className="oil-frame" style={tint}>
            <Image src="/img/pack_sizes_groundnut.jpg" alt="INDYUG bottles in three sizes" width={1053} height={1400} sizes="160px" />
          </div>
        </div>
      </div>

      <div className="buy">
        <span className="chip chip-dot" style={tint}>
          {product.method} · {USE_LABEL[product.use]}
        </span>
        <h1>{product.name}</h1>
        <p className="oil-te" lang="te" style={{ fontSize: 20 }}>
          {product.nameTe} <span className="muted">· {product.nameRoman}</span>
        </p>
        <p className="lede">{product.blurb}</p>
        <div className="price-row">
          <span className="price">{inr(v.pricePaise)}</span>
          {save > 0 && <s>{inr(v.mrpPaise)}</s>}
          {save > 0 && <span className="save">Save {inr(save)}</span>}
          <span className="price-sub">{inr(perLitrePaise(v.pricePaise, size))}/L</span>
        </div>
        {batch && (
          <Link className="pressed" href={`/trace#${batch.code}`}>
            Pressed on {fmtDate(batch.pressedOn)} · Batch {batch.code}
          </Link>
        )}
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="sr-only">Pack size</legend>
          <div className="pack-tiles">
            {product.variants.map((x) => (
              <span key={x.size} style={{ display: "contents" }}>
                <input type="radio" name="size" id={`s-${x.size}`} value={x.size} checked={size === x.size} onChange={() => setSize(x.size)} />
                <label htmlFor={`s-${x.size}`}>
                  {best === x.size && <span className="best">Best value</span>}
                  <b>{PACK_SIZES[x.size].label}</b>
                  <span className="pp">{inr(x.pricePaise)}</span>
                  <small>{x.stock === 0 ? "Sold out" : `${inr(perLitrePaise(x.pricePaise, x.size))}/L`}</small>
                </label>
              </span>
            ))}
          </div>
        </fieldset>
        <div className="buy-row">
          <div className="qty" aria-label="Quantity">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One less">
              −
            </button>
            <output aria-live="polite">{qty}</output>
            <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="One more">
              +
            </button>
          </div>
          <button
            className="btn btn-primary"
            type="button"
            disabled={soldOut}
            onClick={(e) => {
              add(product.slug, size, qty, e.currentTarget);
              setSlosh((n) => n + 1);
            }}
          >
            <Icon name="cart" /> {soldOut ? "Sold out" : "Add to basket"}
          </button>
        </div>
        <p className="promise">
          ✓ Same-day in L.B. Nagar &amp; nearby · Cash on delivery &amp; UPI{bundle ? ` · Buy ${bundle.minQty} save ${bundle.pct}%` : ""}
        </p>
        <a className="btn btn-wa btn-block" href={waLink(SITE.whatsapp, `Hi INDYUG, I'd like ${qty} × ${product.name} ${PACK_SIZES[size].label}`)} rel="noopener">
          <Icon name="wa" /> Order this on WhatsApp
        </a>
        <div className="assure">
          <div>
            <Icon name="therm" />
            <span>Pressed below 45 °C, never refined</span>
          </div>
          <div>
            <Icon name="truck" />
            <span>Same-day in L.B. Nagar</span>
          </div>
          <div>
            <Icon name="cash" />
            <span>Cash on delivery or UPI</span>
          </div>
          <div>
            <Icon name="shield" />
            <span>FSSAI licensed</span>
          </div>
        </div>
        <PinChecker variant="inline" />
      </div>
    </div>
  );
}
