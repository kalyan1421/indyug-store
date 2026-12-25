"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CouponCheck } from "@/app/[lang]/(store)/checkout/actions";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { defaultSize, heroCutout, packImage } from "@/lib/images";
import { inr, litres, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { BasketCoupon } from "./BasketCoupon";
import { BasketProblems } from "./BasketProblems";
import { useCart } from "./CartProvider";
import { useHref, useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

export function CartDrawer() {
  const { catalog, totals, lines, drawerOpen, closeDrawer, setQty, add, toastMessage, openDrawer } = useCart();
  const [coupon, setCoupon] = useState<CouponCheck | null>(null);
  const lang = useLang();
  const t = common[lang];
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
  const due = merch - (coupon?.ok ? coupon.discountPaise : 0);
  const left = totals.freeDeliveryShortfallPaise;
  const leftMl = totals.freeDeliveryShortfallMl;
  // Free delivery comes from 5 L of oil, or from the order value when that rule is on (free > 0).
  const progress = Math.min(100, Math.max(free > 0 ? merch / free : 0, totals.volumeMl / freeMl) * 100);
  const text =
    `${t.basketWa}\n` +
    totals.lines.map((l) => `• ${l.name} ${PACK_SIZES[l.size].label} × ${l.qty}`).join("\n") +
    `\n${t.subtotal} ${inr(merch)}`;
  const variantOf = (slug: string, size: PackSize) => catalog.products.find((p) => p.slug === slug)?.variants.find((v) => v.size === size);
  const mrpSaved = totals.lines.reduce((sum, l) => sum + Math.max(0, ((variantOf(l.slug, l.size)?.mrpPaise ?? 0) - l.unitPaise) * l.qty), 0);
  // Quick adds: the first few products in stock that are not in the basket yet, in the shop's order.
  const inBasket = new Set(lines.map((l) => l.slug));
  const inStock = (p: (typeof catalog.products)[number]) => {
    const stock = variantOf(p.slug, defaultSize(p))?.stock;
    return stock !== undefined && stock !== 0;
  };
  const suggestions = catalog.products.filter((p) => !inBasket.has(p.slug) && inStock(p)).slice(0, 4);
  const count = totals.lines.reduce((n, l) => n + l.qty, 0);

  return (
    <>
      <div className={`drawer${drawerOpen ? " open" : ""}`} id="cart" aria-hidden={!drawerOpen}>
        <div className="drawer-shade" onClick={closeDrawer} />
        <div className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" ref={panel}>
          <div className="drawer-head">
            <h2 id="cart-title">
              {t.yourBasket}
              {count > 0 && <small>{t.itemCount(count)}</small>}
            </h2>
            <button className="icon-btn" type="button" onClick={closeDrawer} aria-label={t.closeBasket}>
              <Icon name="close" />
            </button>
          </div>
          <div className="drawer-body">
            <BasketProblems />
            {totals.lines.length === 0 ? (
              <div className="empty" style={{ marginTop: 24 }}>
                {totals.problems.length === 0 && <b>{t.emptyBasket}</b>}
                <p className="muted">{t.emptyHint}</p>
                <Link className="btn btn-primary" href={h("/shop")} onClick={closeDrawer}>
                  {t.shopOils}
                </Link>
              </div>
            ) : (
              <>
                <div className="bk-free" aria-live="polite">
                  <Icon name="truck" />
                  <div>
                    <span>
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
                </div>
                <ul className="bk-lines">
                  {totals.lines.map((l) => {
                    const product = catalog.products.find((p) => p.slug === l.slug)!;
                    const mrp = variantOf(l.slug, l.size)?.mrpPaise ?? 0;
                    const cut = heroCutout(product, l.size);
                    const name = lang === "te" && product.nameTe ? product.nameTe : l.name;
                    return (
                      <li className="bk-line" key={`${l.slug}-${l.size}`}>
                        <div className="sum-thumb" style={{ "--c": product.tint } as React.CSSProperties}>
                          <Image src={cut ?? packImage(product, l.size, true)} alt="" width={76} height={104} sizes="64px" className={cut ? "cut" : undefined} />
                        </div>
                        <div className="bk-info">
                          <div className="bk-top">
                            <b>{name}</b>
                            <span className="bk-price">
                              {inr(l.grossPaise)}
                              {mrp > l.unitPaise && <s>{inr(mrp * l.qty)}</s>}
                            </span>
                          </div>
                          <span className="muted bk-size">
                            {PACK_SIZES[l.size].label} · {inr(l.unitPaise)}
                          </span>
                          <div className="bk-row">
                            <div className="qty">
                              <button type="button" onClick={() => setQty(l.slug, l.size, l.qty - 1)} aria-label={t.oneLessOf(l.name)}>
                                <Icon name="minus" />
                              </button>
                              <span>{l.qty}</span>
                              <button type="button" onClick={() => setQty(l.slug, l.size, l.qty + 1)} aria-label={t.oneMoreOf(l.name)}>
                                <Icon name="plus" />
                              </button>
                            </div>
                            <button className="remove" type="button" onClick={() => setQty(l.slug, l.size, 0)}>
                              {t.remove}
                              <span className="sr-only">: {l.name}</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {suggestions.length > 0 && (
                  <section className="bk-more" aria-labelledby="bk-more-title">
                    <h3 id="bk-more-title">{t.alsoLike}</h3>
                    <ul>
                      {suggestions.map((p) => {
                        const size = defaultSize(p);
                        const v = p.variants.find((x) => x.size === size)!;
                        const cut = heroCutout(p, size);
                        return (
                          <li key={p.slug} style={{ "--c": p.tint } as React.CSSProperties}>
                            <div className="bk-more-img">
                              <Image src={cut ?? packImage(p, size, true)} alt="" width={76} height={104} sizes="56px" className={cut ? "cut" : undefined} />
                            </div>
                            <b>{lang === "te" && p.nameTe ? p.nameTe : p.name}</b>
                            <span className="muted">
                              {PACK_SIZES[size].label} · {inr(v.pricePaise)}
                            </span>
                            <button type="button" className="bk-add" onClick={(e) => add(p.slug, size, 1, e.currentTarget)}>
                              <Icon name="plus" /> {t.addMore}
                              <span className="sr-only">: {p.name} {PACK_SIZES[size].label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
          {totals.lines.length > 0 && (
            <div className="drawer-foot">
              <BasketCoupon lines={lines} onChange={setCoupon} />
              <div className="totals">
                {totals.bundleDiscountPaise > 0 && (
                  <div style={{ color: "var(--ok)" }}>
                    <span>{t.bundleSavings}</span>
                    <span>− {inr(totals.bundleDiscountPaise)}</span>
                  </div>
                )}
                {coupon?.ok && (
                  <div style={{ color: "var(--ok)" }}>
                    <span>{coupon.code}</span>
                    <span>− {inr(coupon.discountPaise)}</span>
                  </div>
                )}
                <div className="grand">
                  <span>{t.subtotal}</span>
                  <span>{inr(due)}</span>
                </div>
              </div>
              {mrpSaved + totals.bundleDiscountPaise > 0 && <p className="sum-saved">{t.mrpSaved(inr(mrpSaved + totals.bundleDiscountPaise))}</p>}
              <p className="muted bk-note">{t.deliveryAtCheckout}</p>
              <ul className="bk-trust">
                {t.trust.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <Link className="btn btn-primary btn-block bk-go" href={h("/checkout")} onClick={closeDrawer}>
                {t.checkoutTotal(inr(due))} <Icon name="arrow" />
              </Link>
              <a className="bk-wa" href={waLink(SITE.whatsapp, text)} rel="noopener">
                <Icon name="wa" /> {t.orderWaInstead}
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
