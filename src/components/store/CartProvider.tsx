"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { gaItem, rupees, track } from "@/lib/analytics";
import { MAX_QTY, quote, type CartLineInput, type Quote } from "@/lib/pricing";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { Catalog, PackSize, Product } from "@/lib/types";

export type PublicCatalog = Pick<Catalog, "products" | "bundles" | "settings" | "zones">;

type CartContext = {
  catalog: PublicCatalog;
  lines: CartLineInput[];
  count: number;
  totals: Quote;
  add: (slug: string, size: PackSize, qty?: number, from?: HTMLElement | null) => void;
  setQty: (slug: string, size: PackSize, qty: number) => void;
  clear: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toast: (message: string) => void;
  toastMessage: string | null;
};

const Ctx = createContext<CartContext | null>(null);
const KEY = "indyug_cart";

function parse(raw: string | null): CartLineInput[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((l) => l && typeof l.slug === "string" && l.size in PACK_SIZES && Number.isInteger(l.qty)) : [];
  } catch {
    return [];
  }
}

// The cart lives in localStorage, read through useSyncExternalStore so server HTML (empty cart)
// and the first client render agree, and other tabs stay in sync.
const listeners = new Set<() => void>();
let memoryCart = "[]"; // used when storage is blocked
function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return memoryCart;
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", onStorage);
  };
}
function writeLines(next: CartLineInput[]) {
  const raw = JSON.stringify(next);
  memoryCart = raw;
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* storage blocked: cart lives for this page only */
  }
  listeners.forEach((l) => l());
}
const readStored = () => parse(readRaw());

export function CartProvider({ catalog, children }: { catalog: PublicCatalog; children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const lines = useMemo(() => parse(raw), [raw]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);


  const toast = useCallback((message: string) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const add = useCallback<CartContext["add"]>(
    (slug, size, qty = 1, from) => {
      const current = readStored();
      const i = current.findIndex((l) => l.slug === slug && l.size === size);
      if (i >= 0) current[i] = { ...current[i], qty: Math.min(MAX_QTY, current[i].qty + qty) };
      else current.push({ slug, size, qty: Math.min(MAX_QTY, qty) });
      writeLines(current);
      const product = catalog.products.find((p) => p.slug === slug);
      if (product) flyCard(product, size, qty, from);
      const name = product?.name ?? "Oil";
      toast(`Added ${name}, ${PACK_SIZES[size].label}`);
      const unit = product?.variants.find((v) => v.size === size)?.pricePaise ?? 0;
      track("add_to_cart", { currency: "INR", value: rupees(unit * qty), items: [gaItem(slug, name, size, unit, qty)] });
    },
    [catalog.products, toast],
  );

  const setQty = useCallback<CartContext["setQty"]>(
    (slug, size, qty) => {
      if (qty <= 0) {
        const p = catalog.products.find((x) => x.slug === slug);
        const unit = p?.variants.find((v) => v.size === size)?.pricePaise ?? 0;
        const was = readStored().find((l) => l.slug === slug && l.size === size)?.qty ?? 0;
        track("remove_from_cart", { currency: "INR", value: rupees(unit * was), items: [gaItem(slug, p?.name ?? slug, size, unit, was)] });
      }
      const next = readStored()
        .map((l) => (l.slug === slug && l.size === size ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
        .filter((l) => l.qty > 0);
      writeLines(next);
    },
    [catalog.products],
  );

  const totals = useMemo(() => quote({ lines }, { catalog }), [lines, catalog]);

  const value: CartContext = {
    catalog,
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    totals,
    add,
    setQty,
    clear: () => writeLines([]),
    drawerOpen,
    openDrawer: () => {
      setDrawerOpen(true);
      track("view_cart", { currency: "INR", value: rupees(totals.merchandisePaise), items: totals.lines.map((l) => gaItem(l.slug, l.name, l.size, l.unitPaise, l.qty)) });
    },
    closeDrawer: () => setDrawerOpen(false),
    toast,
    toastMessage,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}

/**
 * The added bottle pops out of the tapped button as a card, rests in the middle of the screen, then shrinks
 * into the basket icon, which rings as it lands. Decorative only: the toast announces the add.
 * Reduced motion: the card fades in and out in place.
 */
function flyCard(product: Product, size: PackSize, qty: number, from?: HTMLElement | null) {
  const to = document.querySelector<HTMLElement>("[data-cart-icon]");
  const variant = product.variants.find((v) => v.size === size);
  const src = variant?.image ?? product.variants.find((v) => v.image)?.image;
  document.querySelector(".add-pop")?.remove();

  const card = document.createElement("div");
  card.className = "add-pop";
  card.setAttribute("aria-hidden", "true");
  card.style.setProperty("--c", product.tint);
  const frame = document.createElement("div");
  frame.className = "ap-img";
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    frame.append(img);
  }
  const body = document.createElement("div");
  body.className = "ap-body";
  const tag = document.createElement("span");
  tag.className = "ap-tag";
  tag.textContent = "Added to basket";
  const name = document.createElement("b");
  name.textContent = product.name;
  const meta = document.createElement("span");
  meta.textContent = `${PACK_SIZES[size].label}${qty > 1 ? ` × ${qty}` : ""} · ${inr((variant?.pricePaise ?? 0) * qty)}`;
  body.append(tag, name, meta);
  card.append(frame, body);
  document.body.append(card);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rest = "translate(-50%,-50%) scale(1)";
  if (still || !from || !to) {
    card.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1800 }).onfinish = () => card.remove();
    return;
  }
  // offsets from the screen centre, where the card rests
  const cx = innerWidth / 2,
    cy = innerHeight / 2;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const fromT = `translate(calc(-50% + ${a.left + a.width / 2 - cx}px), calc(-50% + ${a.top + a.height / 2 - cy}px)) scale(.3)`;
  const toT = `translate(calc(-50% + ${b.left + b.width / 2 - cx}px), calc(-50% + ${b.top + b.height / 2 - cy}px)) scale(.08)`;
  card.animate(
    [
      { transform: fromT, opacity: 0 },
      { transform: rest, opacity: 1, offset: 0.24, easing: "ease-in-out" },
      { transform: rest, opacity: 1, offset: 0.66, easing: "cubic-bezier(.6,0,.4,1)" },
      { transform: toT, opacity: 0.4 },
    ],
    { duration: 1700, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
  ).onfinish = () => {
    card.remove();
    to.style.setProperty("--drop", product.tint);
    to.classList.remove("bump");
    void to.offsetWidth;
    to.classList.add("bump");
  };
}
