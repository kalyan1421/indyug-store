"use client";

import { useCart } from "@/components/store/CartProvider";
import type { PackSize } from "@/lib/types";

/** Puts every still-sold line of a past order back in the basket and opens it. */
export function OrderAgain({ lines, label }: { lines: { slug: string; size: PackSize; qty: number }[]; label: string }) {
  const { add, openDrawer } = useCart();
  if (!lines.length) return null;
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={(e) => {
        for (const l of lines) add(l.slug, l.size, l.qty, e.currentTarget);
        openDrawer();
      }}
    >
      {label}
    </button>
  );
}
