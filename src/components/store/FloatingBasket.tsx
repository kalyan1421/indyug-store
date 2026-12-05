"use client";

// The basket that sits at the bottom centre of the screen whenever the cart has something in it: a woven
// basket with up to three of the cart's bottles peeking over the rim and the item count. Tapping it opens
// the basket drawer. New items fly in from their product photo (flyToBasket.ts). Hidden while the drawer is
// open and during checkout.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useCart } from "./CartProvider";
import { useHref, useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";
import { inr } from "@/lib/sizes";

const SLOTS = [
  { x: 0, r: 0 },
  { x: -22, r: -9 },
  { x: 22, r: 9 },
];

/**
 * A cut-out of the pack (public/products/cut, scripts/make_cutouts.py), or null for the 5 L tubs, whose
 * white plastic can't be cut from the white background; those show in a tinted frame.
 */
export const cutoutOf = (image: string) =>
  /-5l\.webp$/.test(image) ? null : `/products/cut/${image.split("/").pop()}`;

function Bottle({
  image,
  tint,
  slot,
  line,
}: {
  image: string;
  tint: string;
  slot: number;
  line: string;
}) {
  const cut = cutoutOf(image);
  const [failed, setFailed] = useState(false);
  const framed = !cut || failed;
  const s = SLOTS[slot];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny decorative cut-out, positioned by hand
    <img
      className={`fb-item${framed ? " framed" : ""}`}
      data-line={line}
      src={framed ? image : cut}
      alt=""
      onError={() => setFailed(true)}
      style={
        {
          "--c": tint,
          "--x": `${s.x}px`,
          "--r": `${s.r}deg`,
        } as React.CSSProperties
      }
    />
  );
}

const noop = () => () => {};

export function FloatingBasket() {
  const { lines, count, catalog, drawerOpen, openDrawer, totals } = useCart();
  const pathname = usePathname();
  const t = common[useLang()];
  const h = useHref();
  // This sits in a Suspense boundary that hydrates after CartProvider, which by then already holds the stored cart:
  // render nothing until this component itself has hydrated, so its first render matches the server's (empty) HTML.
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (
    !hydrated ||
    count === 0 ||
    drawerOpen ||
    pathname.startsWith(h("/checkout"))
  )
    return null;

  // the three most recently added packs, newest in the middle
  const shown = lines
    .slice(-3)
    .reverse()
    .flatMap((l) => {
      const p = catalog.products.find((x) => x.slug === l.slug);
      const image = p?.variants.find((v) => v.size === l.size)?.image;
      return p && image
        ? [{ line: `${l.slug}-${l.size}`, image, tint: p.tint }]
        : [];
    });

  return (
    <>
      {/* phones: a bar along the bottom with the basket total and a straight path to checkout; the basket sits at its left */}
      <div className="cart-bar">
        <button
          type="button"
          className="cb-total"
          onClick={openDrawer}
          aria-label={t.openBasket(count)}
        >
          <b>{inr(totals.merchandisePaise)}</b>
          <small>
            {t.itemCount(count)} · {t.viewBasket}
          </small>
        </button>
        <Link className="btn btn-gold" href={h("/checkout")}>
          {t.checkout} →
        </Link>
      </div>
      <button
        type="button"
        className="fly-basket"
        data-float-basket
        onClick={openDrawer}
        aria-label={t.openBasket(count)}
      >
        <svg viewBox="0 0 120 100" className="fb-back" aria-hidden="true">
          <path
            d="M24 48C24 8 96 8 96 48"
            fill="none"
            stroke="#7a4e2c"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M24 48C24 8 96 8 96 48"
            fill="none"
            stroke="#c48b4a"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="6 5"
          />
          <ellipse cx="60" cy="48" rx="46" ry="9" fill="#4a2f1a" />
        </svg>
        <span className="fb-in" aria-hidden="true">
          {shown.map((b, i) => (
            <Bottle key={b.line} {...b} slot={i} />
          ))}
        </span>
        <span className="fb-fly" aria-hidden="true" />
        <svg viewBox="0 0 120 100" className="fb-front" aria-hidden="true">
          <defs>
            <linearGradient id="fbw" x1="0" x2="1">
              <stop offset="0" stopColor="#9c6a35" />
              <stop offset=".5" stopColor="#c48b4a" />
              <stop offset="1" stopColor="#94622f" />
            </linearGradient>
          </defs>
          <path
            d="M12 48h96l-10 44a6 6 0 0 1-6 5H28a6 6 0 0 1-6-5Z"
            fill="url(#fbw)"
          />
          <g stroke="#7a4e2c" strokeWidth="2" opacity=".55" fill="none">
            <path d="M16 62h88M19 76h82M22 89h76" />
            <path d="M36 50l3 46M60 50v46M84 50l-3 46" />
          </g>
          <rect
            x="8"
            y="42"
            width="104"
            height="11"
            rx="5.5"
            fill="#d29a55"
            stroke="#7a4e2c"
            strokeWidth="2"
          />
        </svg>
        <span className="fb-count" aria-hidden="true">
          {count}
        </span>
      </button>
    </>
  );
}
