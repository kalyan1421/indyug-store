import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import { defaultSize } from "./images";
import { quote } from "./pricing";
import { freeDeliveryRule, PACK_SIZES, perUnit, SIZE_ORDER } from "./sizes";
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

describe("live prices (final list, 5 Dec 2026)", () => {
  const pack = (slug: string, size: string) => live.products.find((p) => p.slug === slug)!.variants.find((v) => v.size === size)!;

  const SPECIAL_1L: Record<string, number> = { "groundnut-oil": 380, "coconut-oil": 800, "mustard-oil": 450, "safflower-oil": 460, "sesame-oil": 580 };

  it("sells 1 L of the hero oils at the Special Price, every other pack at MRP less 10% rounded down", () => {
    for (const p of live.products)
      for (const v of p.variants) {
        const special = v.size === "1l" ? SPECIAL_1L[p.slug] : undefined;
        expect(v.pricePaise / 100).toBe(special ?? Math.floor((v.mrpPaise / 100) * 90 / 100));
      }
    expect(pack("groundnut-oil", "1l")).toMatchObject({ mrpPaise: 48900, pricePaise: 38000 });
    expect(pack("groundnut-oil", "500ml")).toMatchObject({ mrpPaise: 24900, pricePaise: 22400 });
    expect(pack("groundnut-oil", "5l")).toMatchObject({ mrpPaise: 244900, pricePaise: 220400 });
    expect(pack("castor-oil", "500ml")).toMatchObject({ mrpPaise: 52900, pricePaise: 47600 });
  });

  it("lists the hero oils first, in order", () => {
    expect(live.products.slice(0, 6).map((p) => p.slug)).toEqual(["groundnut-oil", "coconut-oil", "mustard-oil", "safflower-oil", "sesame-oil", "castor-oil"]);
  });

  it("does not sell packs without an MRP", () => {
    expect(live.products.find((p) => p.slug === "kalonji-oil")!.variants).toHaveLength(0);
    expect(live.products.find((p) => p.slug === "groundnut-oil")!.variants.map((v) => v.size)).toEqual(["500ml", "1l", "5l"]);
  });

  it("delivers free anywhere in Hyderabad on 5 L or more, and only then", () => {
    expect(live.settings).toMatchObject({ freeDeliveryOverPaise: 0, freeDeliveryMinMl: 5000 });
    expect(freeDeliveryRule(live.settings, "en")).toBe("5 L");
    const far = { lines: [{ slug: "sesame-oil", size: "1l" as const, qty: 4 }], pincode: "500032", couponCode: null };
    const r4 = quote(far, { catalog: live, coupon: null, now: new Date("2026-12-05T10:00:00+05:30") });
    expect(r4.merchandisePaise).toBeGreaterThan(99900); // over the old ₹999 line, still paid delivery
    expect(r4.deliveryFeePaise).toBe(6000);
    expect(r4.freeDeliveryShortfallPaise).toBe(0);
    expect(r4.freeDeliveryShortfallMl).toBe(1000);
    const r5 = quote({ ...far, lines: [{ slug: "groundnut-oil", size: "5l", qty: 1 }] }, { catalog: live, coupon: null, now: new Date("2026-12-05T10:00:00+05:30") });
    expect(r5.deliveryFeePaise).toBe(0);
  });

  it("serves pincodes across Hyderabad, not only near the press", () => {
    for (const pin of ["500032", "500072", "500003", "501218", "500014"]) expect(live.zones.some((z) => z.pincode === pin)).toBe(true);
  });

  it("INDYUG5 takes 5% off on top of the Special Price", () => {
    const INDYUG5: Coupon = {
      code: "INDYUG5", kind: "pct", value: 5, minOrderPaise: 0, maxDiscountPaise: null, sizes: null,
      description: "5% off any oil, any pack", startsAt: null, endsAt: null, maxUses: null, used: 0, active: true,
    };
    const r = quote({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: "500074", couponCode: "INDYUG5" }, { catalog: live, coupon: INDYUG5, now: new Date("2026-12-05T10:00:00+05:30") });
    expect(r.couponDiscountPaise).toBe(1900);
    expect(r.totalPaise).toBe(36100); // ₹380 − ₹19
  });
});
