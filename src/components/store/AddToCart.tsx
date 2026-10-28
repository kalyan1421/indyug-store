"use client";

import type { ReactNode } from "react";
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
  return (
    <button
      className={className}
      type="button"
      onClick={(e) => {
        add(slug, size, qty, e.currentTarget);
        onAdded?.();
      }}
    >
      {children}
    </button>
  );
}

export function CartButton() {
  const { count, openDrawer } = useCart();
  return (
    <button className="icon-btn" type="button" onClick={openDrawer} aria-label={`Open basket, ${count} items`} data-cart-icon>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 6h15l-1.5 8.5H7.5L6 6Zm0 0L5 3H2" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
      </svg>
      <span className="cart-count" data-n={count} aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
