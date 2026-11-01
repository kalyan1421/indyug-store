"use client";

import { useEffect } from "react";
import { rupees, track } from "@/lib/analytics";
import { PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";

const SENT = "indyug_ga_purchases";

/** GA4 purchase, once per order on this device (reloading the order page doesn't count twice). */
export function PurchaseTracker({
  number,
  totalPaise,
  deliveryFeePaise,
  coupon,
  paymentMethod,
  items,
}: {
  number: string;
  totalPaise: number;
  deliveryFeePaise: number;
  coupon: string | null;
  paymentMethod: string;
  items: { productName: string; size: string; qty: number; unitPaise: number }[];
}) {
  useEffect(() => {
    let sent: string[] = [];
    try {
      sent = JSON.parse(localStorage.getItem(SENT) || "[]");
    } catch {
      /* blocked */
    }
    if (sent.includes(number)) return;
    track("purchase", {
      transaction_id: number,
      currency: "INR",
      value: rupees(totalPaise),
      shipping: rupees(deliveryFeePaise),
      coupon: coupon ?? undefined,
      payment_type: paymentMethod === "cod" ? "Cash on delivery" : "Razorpay",
      items: items.map((i) => ({
        item_name: i.productName,
        item_variant: PACK_SIZES[i.size as PackSize]?.label ?? i.size,
        price: rupees(i.unitPaise),
        quantity: i.qty,
        item_brand: "INDYUG",
      })),
    });
    try {
      localStorage.setItem(SENT, JSON.stringify([...sent, number].slice(-50)));
    } catch {
      /* blocked */
    }
  }, [number, totalPaise, deliveryFeePaise, coupon, paymentMethod, items]);
  return null;
}
