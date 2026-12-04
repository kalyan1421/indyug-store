import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import { defaultSize } from "./images";
import { quote } from "./pricing";
import { PACK_SIZES, perUnit, SIZE_ORDER } from "./sizes";
import type { Catalog, Coupon, Product } from "./types";

const live = seed as Catalog;

describe("pack units", () => {
  it("prices oils per litre, weights per kg and pieces per piece", () => {
    expect(perUnit(44000, "1l")).toMatch(/440\/L$/);
    expect(perUnit(22400, "500ml")).toMatch(/448\/L$/);
    expect(perUnit(8000, "250g")).toMatch(/320\/kg$/);
    expect(perUnit(29700, "3pc")).toMatch(/99\/pc$/);
  });

  it("counts kg like litres for free delivery and pieces as nothing", () => {
    expect(PACK_SIZES["5kg"].litres).toBe(5);
    expect(PACK_SIZES["6pc"].litres).toBe(0);
  });

  it("lists oils first, then weights, then pieces", () => {
    expect(SIZE_ORDER.indexOf("15l")).toBeLessThan(SIZE_ORDER.indexOf("100g"));
    expect(SIZE_ORDER.indexOf("5kg")).toBeLessThan(SIZE_ORDER.indexOf("1pc"));
  });

  it("gives a product with no priced pack a default size instead of crashing", () => {
    const soon = { ...live.products[0], variants: [] } as Product;
    expect(defaultSize(soon)).toBe("1l");
  });
});

describe("live prices (Satish's MRP, 10% off)", () => {
  const pack = (slug: string, size: string) => live.products.find((p) => p.slug === slug)!.variants.find((v) => v.size === size)!;

  it("sells every priced pack at MRP less 10%, rounded down to the rupee", () => {
    for (const p of live.products)
      for (const v of p.variants) expect(v.pricePaise / 100).toBe(Math.floor((v.mrpPaise / 100) * 0.9));
    expect(pack("groundnut-oil", "1l")).toMatchObject({ mrpPaise: 48900, pricePaise: 44000 });
    expect(pack("castor-oil", "500ml")).toMatchObject({ mrpPaise: 52900, pricePaise: 47600 });
  });

  it("does not sell packs without an MRP", () => {
    expect(live.products.find((p) => p.slug === "kalonji-oil")!.variants).toHaveLength(0);
    expect(live.products.find((p) => p.slug === "groundnut-oil")!.variants.map((v) => v.size)).toEqual(["500ml", "1l", "5l"]);
  });

  it("INDYUG5 takes 5% off on top of the 10% price", () => {
    const INDYUG5: Coupon = {
      code: "INDYUG5", kind: "pct", value: 5, minOrderPaise: 0, maxDiscountPaise: null, sizes: null,
      description: "5% off any oil, any pack", startsAt: null, endsAt: null, maxUses: null, used: 0, active: true,
    };
    const r = quote({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: "500074", couponCode: "INDYUG5" }, { catalog: live, coupon: INDYUG5, now: new Date("2026-12-05T10:00:00+05:30") });
    expect(r.couponDiscountPaise).toBe(2200);
    expect(r.totalPaise).toBe(41800);
  });
});
