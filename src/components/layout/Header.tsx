"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { CartButton } from "@/components/store/AddToCart";
import { useCart } from "@/components/store/CartProvider";
import { SITE } from "@/lib/brand";
import { MAIN_NAV, SHEET_NAV } from "@/lib/content";
import { waLink } from "@/lib/format";
import { inr } from "@/lib/sizes";

/** Highlights the current section. Reads the URL, so it sits in Suspense for pages with unknown paths. */
function MainNav({ highlight }: { highlight: boolean }) {
  return highlight ? <CurrentNav /> : <NavLinks pathname={null} />;
}
function CurrentNav() {
  return <NavLinks pathname={usePathname()} />;
}
function NavLinks({ pathname }: { pathname: string | null }) {
  const current = (href: string) => !!pathname && (pathname === href || pathname.startsWith(href + "/"));
  return (
    <nav className="nav" aria-label="Main">
      {MAIN_NAV.map((n) => (
        <Link key={n.href} href={n.href} aria-current={current(n.href) ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function Header() {
  const { catalog } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Links inside the menus close them; the next page renders with them shut.
  const closeMenus = () => {
    setSheetOpen(false);
    setSearchOpen(false);
  };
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
      setSheetOpen(false);
      setSearchOpen(false);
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
          <Suspense fallback={<MainNav highlight={false} />}>
            <MainNav highlight />
          </Suspense>
          <div className="head-actions">
            <Link className="lang" href="/te" lang="te" hrefLang="te">
              తెలుగు
            </Link>
            <button className="icon-btn" type="button" aria-label="Search oils" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>
              <Icon name="search" />
            </button>
            <Link className="icon-btn account-btn" href="/account" aria-label="Your account">
              <Icon name="user" />
            </Link>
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
                  <Link key={p.slug} href={`/oils/${p.slug}`} onClick={closeMenus} style={{ "--c": p.tint } as React.CSSProperties}>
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
            <Link href="/account" onClick={closeMenus} tabIndex={sheetOpen ? undefined : -1}>
              Your account &amp; orders
            </Link>
            {SHEET_NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={closeMenus} tabIndex={sheetOpen ? undefined : -1}>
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
