// Sales figures for the admin. Pure functions over order rows, so they are easy to test.

import { PACK_SIZES } from "./sizes";
import type { PackSize } from "./types";

export type ReportOrder = {
  number: string;
  status: string;
  payment_method: "cod" | "razorpay";
  total_paise: number;
  delivery_fee_paise: number;
  coupon_discount_paise: number;
  bundle_discount_paise: number;
  placed_at: string;
  order_items: { product_name: string; size: string; qty: number; unit_paise: number }[];
};

const COUNTED = new Set(["placed", "confirmed", "packed", "out_for_delivery", "delivered"]);
const istDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

export function salesReport(orders: ReportOrder[]) {
  const sold = orders.filter((o) => COUNTED.has(o.status));
  const byDay = new Map<string, { orders: number; paise: number }>();
  const byOil = new Map<string, { qty: number; litres: number; paise: number }>();
  for (const o of sold) {
    const d = istDay.format(new Date(o.placed_at));
    const day = byDay.get(d) ?? { orders: 0, paise: 0 };
    day.orders += 1;
    day.paise += o.total_paise;
    byDay.set(d, day);
    for (const i of o.order_items) {
      const oil = byOil.get(i.product_name) ?? { qty: 0, litres: 0, paise: 0 };
      oil.qty += i.qty;
      oil.litres += i.qty * (PACK_SIZES[i.size as PackSize]?.litres ?? 0);
      oil.paise += i.qty * i.unit_paise;
      byOil.set(i.product_name, oil);
    }
  }
  const total = sold.reduce((s, o) => s + o.total_paise, 0);
  return {
    orders: sold.length,
    totalPaise: total,
    averagePaise: sold.length ? Math.round(total / sold.length) : 0,
    codPaise: sold.filter((o) => o.payment_method === "cod").reduce((s, o) => s + o.total_paise, 0),
    onlinePaise: sold.filter((o) => o.payment_method === "razorpay").reduce((s, o) => s + o.total_paise, 0),
    discountsPaise: sold.reduce((s, o) => s + o.coupon_discount_paise + o.bundle_discount_paise, 0),
    deliveryFeesPaise: sold.reduce((s, o) => s + o.delivery_fee_paise, 0),
    cancelled: orders.filter((o) => o.status === "cancelled" || o.status === "returned").length,
    byDay: [...byDay.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([day, v]) => ({ day, ...v })),
    byOil: [...byOil.entries()].sort(([, a], [, b]) => b.paise - a.paise).map(([name, v]) => ({ name, ...v })),
  };
}

/** Inclusive IST date range from yyyy-mm-dd strings, as ISO timestamps for a placed_at filter. */
export function istRange(from: string, to: string) {
  return { fromIso: new Date(`${from}T00:00:00+05:30`).toISOString(), toIso: new Date(`${to}T23:59:59.999+05:30`).toISOString() };
}
