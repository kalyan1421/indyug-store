"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { packImage } from "@/lib/images";
import { inr, litres, PACK_SIZES } from "@/lib/sizes";
import { useCart } from "./CartProvider";
import { useHref, useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

export function CartDrawer() {
  const { catalog, totals, drawerOpen, closeDrawer, setQty, toastMessage, openDrawer } = useCart();
  const t = common[useLang()];
  const h = useHref();
  const panel = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    lastFocus.current = document.activeElement;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>(".drawer-head button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>("a,button,input")].filter((x) => !x.hasAttribute("disabled"));
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [drawerOpen, closeDrawer]);

  const { freeDeliveryOverPaise: free, freeDeliveryMinMl: freeMl } = catalog.settings;
  const merch = totals.merchandisePaise;
  const left = totals.freeDeliveryShortfallPaise;
  const leftMl = totals.freeDeliveryShortfallMl;
  // Free delivery comes from 5 L of oil, or from the order value when that rule is on (free > 0).
  const progress = Math.min(100, Math.max(free > 0 ? merch / free : 0, totals.volumeMl / freeMl) * 100);
  const text =
    `${t.basketWa}\n` +
    totals.lines.map((l) => `• ${l.name} ${PACK_SIZES[l.size].label} × ${l.qty}`).join("\n") +
    `\n${t.subtotal} ${inr(merch)}`;

  return (
    <>
      <div className={`drawer${drawerOpen ? " open" : ""}`} id="cart" aria-hidden={!drawerOpen}>
        <div className="drawer-shade" onClick={closeDrawer} />
        <div className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" ref={panel}>
          <div className="drawer-head">
            <h2 id="cart-title">{t.yourBasket}</h2>
            <button className="icon-btn" type="button" onClick={closeDrawer} aria-label={t.closeBasket}>
              <Icon name="close" />
            </button>
          </div>
          <div className="drawer-body">
            {totals.lines.length === 0 ? (
              <div className="empty" style={{ marginTop: 24 }}>
                <b>{t.emptyBasket}</b>
                <p className="muted">{t.emptyHint}</p>
                <Link className="btn btn-primary" href={h("/shop")} onClick={closeDrawer}>
                  {t.shopOils}
                </Link>
              </div>
            ) : (
              totals.lines.map((l) => {
                const product = catalog.products.find((p) => p.slug === l.slug)!;
                return (
                  <div className="line-item" key={`${l.slug}-${l.size}`}>
                    <div className="thumb" style={{ "--c": product.tint } as React.CSSProperties}>
                      <Image src={packImage(product, l.size, true)} alt="" width={64} height={64} />
                    </div>
                    <div>
                      <b>{l.name}</b>
                      <span className="muted">
                        {" "}
                        {PACK_SIZES[l.size].label} · {inr(l.unitPaise)}
                      </span>
                      <div style={{ marginTop: 6 }}>
                        <div className="qty">
                          <button type="button" onClick={() => setQty(l.slug, l.size, l.qty - 1)} aria-label={t.oneLessOf(l.name)}>
                            −
                          </button>
                          <span>{l.qty}</span>
                          <button type="button" onClick={() => setQty(l.slug, l.size, l.qty + 1)} aria-label={t.oneMoreOf(l.name)}>
                            +
                          </button>
                        </div>
                        <button className="remove" type="button" onClick={() => setQty(l.slug, l.size, 0)}>
                          {t.remove}
                        </button>
                      </div>
                    </div>
                    <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(l.grossPaise)}</b>
                  </div>
                );
              })
            )}
          </div>
          {totals.lines.length > 0 && (
            <div className="drawer-foot">
              <div style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 14 }}>
                  {left ? (
                    <>
                      {t.addMore} <b>{inr(left)}</b> {t.orAmount} <b>{litres(leftMl)}</b> {t.moreForFree}
                    </>
                  ) : leftMl ? (
                    <>
                      {t.addMore} <b>{litres(leftMl)}</b> {t.moreForFree}
                    </>
                  ) : (
                    <>
                      <b>{t.freeDelivery}</b> {t.unlocked}
                    </>
                  )}
                </span>
                <div className="progress" style={{ "--p": `${progress}%` } as React.CSSProperties}>
                  <i />
                </div>
              </div>
              <div className="totals">
                {totals.bundleDiscountPaise > 0 && (
                  <div style={{ color: "var(--ok)" }}>
                    <span>{t.bundleSavings}</span>
                    <span>− {inr(totals.bundleDiscountPaise)}</span>
                  </div>
                )}
                <div className="grand">
                  <span>{t.subtotal}</span>
                  <span>{inr(merch)}</span>
                </div>
              </div>
              <Link className="btn btn-primary btn-block" href={h("/checkout")} onClick={closeDrawer}>
                {t.checkout}
              </Link>
              <a className="btn btn-wa btn-block" href={waLink(SITE.whatsapp, text)} rel="noopener">
                {t.sendBasket}
              </a>
            </div>
          )}
        </div>
      </div>
      <div className={`toast${toastMessage ? " show" : ""}`} role="status" aria-live="polite">
        {toastMessage && (
          <>
            {toastMessage}{" "}
            <a
              href="#cart"
              onClick={(e) => {
                e.preventDefault();
                openDrawer();
              }}
            >
              {t.viewBasket}
            </a>
          </>
        )}
      </div>
    </>
  );
}
