"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { gaItem, rupees, track } from "@/lib/analytics";
import { MAX_QTY, quote, type CartLineInput, type Quote } from "@/lib/pricing";
import { PACK_SIZES } from "@/lib/sizes";
import type { Catalog, PackSize } from "@/lib/types";
import { flyToBasket } from "./flyToBasket";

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
      const image = product?.variants.find((v) => v.size === size)?.image;
      if (product) flyToBasket(product, size, image, from);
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
