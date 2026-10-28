"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { CartButton } from "@/components/store/AddToCart";
import { useCart } from "@/components/store/CartProvider";
import { SITE } from "@/lib/brand";
import { MAIN_NAV, SHEET_NAV } from "@/lib/content";
import { waLink } from "@/lib/format";
import { inr } from "@/lib/sizes";

export function Header() {
  const pathname = usePathname();
  const { catalog } = useCart();
  const [scrolled, setScrolled] = useState(false);
  // Each menu remembers the page it was opened on, so navigating closes it.
  const [sheetOn, setSheetOn] = useState<string | null>(null);
  const [searchOn, setSearchOn] = useState<string | null>(null);
  const sheetOpen = sheetOn === pathname;
  const searchOpen = searchOn === pathname;
  const setSheetOpen = (open: boolean) => setSheetOn(open ? pathname : null);
  const setSearchOpen = (open: boolean) => setSearchOn(open ? pathname : null);
  const [q, setQ] = useState("");
  const menuBtn = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const swipeX = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 80);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!sheetOpen) return;
    const opener = menuBtn.current;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => sheetRef.current?.querySelector<HTMLElement>(".sheet-links a")?.focus(), 60);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
      opener?.focus();
    };
  }, [sheetOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSheetOn(null);
      setSearchOn(null);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const term = q.trim().toLowerCase();
  const hits = catalog.products.filter(
    (p) => !term || [p.name, p.nameTe, p.nameRoman, p.slug.replace("-oil", "")].join(" ").toLowerCase().includes(term),
  );
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`site-header${scrolled ? " scrolled" : ""}`}>
        <div className="wrap">
          <Link className="brand" href="/">
            <Image src="/brand/indyug-mark.png" alt="INDYUG, home" width={120} height={53} />
          </Link>
          <nav className="nav" aria-label="Main">
            {MAIN_NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={current(n.href) ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="head-actions">
            <Link className="lang" href="/te" lang="te" hrefLang="te">
              తెలుగు
            </Link>
            <button className="icon-btn" type="button" aria-label="Search oils" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>
              <Icon name="search" />
            </button>
            <CartButton />
            <button
              ref={menuBtn}
              className="icon-btn menu-btn"
              type="button"
              aria-expanded={sheetOpen}
              aria-controls="sheet"
              aria-label="Menu"
              onClick={() => setSheetOpen(true)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
        <div className="search-panel" hidden={!searchOpen}>
          <div className="wrap">
            <label className="sr-only" htmlFor="q">
              Search oils in English or Telugu
            </label>
            <input
              ref={searchInput}
              id="q"
              type="search"
              placeholder="Search: groundnut, palli, నువ్వులు…"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="search-results">
              {hits.length ? (
                hits.map((p) => (
                  <Link key={p.slug} href={`/oils/${p.slug}`} style={{ "--c": p.tint } as React.CSSProperties}>
                    <i />
                    <b>{p.name}</b>
                    <small>
                      {p.nameTe} · {p.nameRoman}
                    </small>
                  </Link>
                ))
              ) : (
                <p className="muted">No oil matches &ldquo;{q}&rdquo;. Try groundnut, palli, nuvvulu or sesame.</p>
              )}
            </div>
          </div>
        </div>
      </header>
      <div
        className={`sheet${sheetOpen ? " open" : ""}`}
        id="sheet"
        aria-hidden={!sheetOpen}
        onTouchStart={(e) => (swipeX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (swipeX.current !== null && e.changedTouches[0].clientX - swipeX.current > 60) setSheetOpen(false);
          swipeX.current = null;
        }}
      >
        <div className="sheet-shade" onClick={() => setSheetOpen(false)} />
        <nav className="sheet-panel" aria-label="Menu" role="dialog" aria-modal="true" ref={sheetRef}>
          <div className="sheet-head">
            <Image src="/brand/indyug-mark.png" alt="" width={90} height={40} />
            <button className="icon-btn" type="button" onClick={() => setSheetOpen(false)} aria-label="Close menu">
              <Icon name="close" />
            </button>
          </div>
          <div className="sheet-links">
            {SHEET_NAV.map((n) => (
              <Link key={n.href} href={n.href} tabIndex={sheetOpen ? undefined : -1}>
                {n.label}
              </Link>
            ))}
          </div>
          <a className="btn btn-wa btn-block" href={waLink(SITE.whatsapp)} rel="noopener" tabIndex={sheetOpen ? undefined : -1}>
            <Icon name="wa" /> Order on WhatsApp
          </a>
          <p className="sheet-note">
            Free delivery over {inr(catalog.settings.freeDeliveryOverPaise)} · Cash on delivery &amp; UPI · {SITE.phone}
          </p>
        </nav>
      </div>
    </>
  );
}
