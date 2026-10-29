"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { PackSize } from "@/lib/types";
import { useCart } from "./CartProvider";

export function AddToCart({
  slug,
  size,
  qty = 1,
  className = "btn btn-ghost quick",
  onAdded,
  children,
}: {
  slug: string;
  size: PackSize;
  qty?: number;
  className?: string;
  onAdded?: () => void;
  children: ReactNode;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1400);
    return () => clearTimeout(t);
  }, [added]);
  return (
    <button
      className={added ? `${className} added` : className}
      type="button"
      onClick={(e) => {
        add(slug, size, qty, e.currentTarget);
        setAdded(true);
        onAdded?.();
      }}
    >
      {added ? "Added" : children}
    </button>
  );
}

export function CartButton() {
  const { count, openDrawer } = useCart();
  return (
    <button className="icon-btn cart-btn" type="button" onClick={openDrawer} aria-label={`Open basket, ${count} items`} data-cart-icon>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 6h15l-1.5 8.5H7.5L6 6Zm0 0L5 3H2" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
      </svg>
      <span className="cart-label" aria-hidden="true">
        Basket
      </span>
      <span className="cart-count" data-n={count} aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
