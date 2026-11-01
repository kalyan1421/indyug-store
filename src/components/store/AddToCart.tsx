"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { MAX_QTY } from "@/lib/pricing";
import type { PackSize } from "@/lib/types";
import { useCart } from "./CartProvider";
import { useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

/**
 * Add button for a pack. Once that pack is in the basket it becomes a stepper (− 2 in basket +) that
 * reads the cart itself, so it stays right after a reload, in other tabs and after drawer edits.
 */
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
  const { add, setQty, lines } = useCart();
  const t = common[useLang()];
  const inCart = lines.find((l) => l.slug === slug && l.size === size)?.qty ?? 0;
  const plus = useRef<HTMLButtonElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef<"plus" | "add" | null>(null);
  // the button under the keyboard focus is swapped out, so hand focus to its replacement
  useEffect(() => {
    if (moveFocus.current === "plus" && inCart > 0) plus.current?.focus();
    if (moveFocus.current === "add" && inCart === 0) addBtn.current?.focus();
    moveFocus.current = null;
  }, [inCart]);

  if (inCart > 0)
    return (
      <div className={`${className} cart-step`}>
        <button
          type="button"
          aria-label={inCart === 1 ? t.removeFromBasket : t.oneLess}
          onClick={(e) => {
            if (inCart === 1 && e.currentTarget === document.activeElement) moveFocus.current = "add";
            setQty(slug, size, inCart - 1);
          }}
        >
          <Icon name={inCart === 1 ? "close" : "minus"} />
        </button>
        <span aria-live="polite">
          <b>{inCart}</b> {t.inBasket}
        </span>
        <button ref={plus} type="button" aria-label={t.oneMore} disabled={inCart >= MAX_QTY} onClick={(e) => add(slug, size, 1, e.currentTarget)}>
          <Icon name="plus" />
        </button>
      </div>
    );
  return (
    <button
      ref={addBtn}
      className={className}
      type="button"
      onClick={(e) => {
        if (e.currentTarget === document.activeElement) moveFocus.current = "plus";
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
  const t = common[useLang()];
  return (
    <button className="icon-btn cart-btn" type="button" onClick={openDrawer} aria-label={t.openBasket(count)} data-cart-icon>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 6h15l-1.5 8.5H7.5L6 6Zm0 0L5 3H2" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
      </svg>
      <span className="cart-label" aria-hidden="true">
        {t.basket}
      </span>
      <span className="cart-count" data-n={count} aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
