import { describe, expect, it } from "vitest";
import { istRange, salesReport, type ReportOrder } from "./reports";

const order = (over: Partial<ReportOrder>): ReportOrder => ({
  number: "IY-1",
  status: "delivered",
  payment_method: "cod",
  total_paise: 38000,
  delivery_fee_paise: 0,
  coupon_discount_paise: 0,
  bundle_discount_paise: 0,
  placed_at: "2026-11-01T05:00:00Z",
  order_items: [{ product_name: "Groundnut Oil", size: "1l", qty: 1, unit_paise: 38000 }],
  ...over,
});

describe("salesReport", () => {
  it("counts placed-and-later orders, skips cancelled and unpaid", () => {
    const r = salesReport([
      order({}),
      order({ payment_method: "razorpay", total_paise: 180500, order_items: [{ product_name: "Groundnut Oil", size: "5l", qty: 1, unit_paise: 180500 }] }),
      order({ status: "cancelled" }),
      order({ status: "pending_payment" }),
    ]);
    expect(r.orders).toBe(2);
    expect(r.totalPaise).toBe(218500);
    expect(r.codPaise).toBe(38000);
    expect(r.onlinePaise).toBe(180500);
    expect(r.cancelled).toBe(1);
    expect(r.byOil).toEqual([{ name: "Groundnut Oil", qty: 2, litres: 6, paise: 218500 }]);
  });

  it("groups by India date, not UTC", () => {
    const r = salesReport([order({ placed_at: "2026-11-01T19:00:00Z" }), order({ placed_at: "2026-11-01T17:00:00Z" })]);
    expect(r.byDay.map((d) => d.day)).toEqual(["2026-11-02", "2026-11-01"]); // 00:30 IST next day vs 22:30 IST
  });
});

describe("istRange", () => {
  it("covers whole India days", () => {
    expect(istRange("2026-11-01", "2026-11-01")).toEqual({ fromIso: "2026-10-31T18:30:00.000Z", toIso: "2026-11-01T18:29:59.999Z" });
  });
});
