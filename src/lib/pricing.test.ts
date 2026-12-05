import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import { bundlePctFor, isOrderable, mergeLines, quote, type QuoteInput } from "./pricing";
import { testCatalog } from "./test-catalog";
import type { Catalog, Coupon } from "./types";

const catalog = testCatalog; // fixed prices for the arithmetic below
const live = seed as Catalog; // the real seed, for the catalogue checks
const NEAR = "500074"; // ring 1, free delivery
const FAR = "501505"; // ring 2, ₹40
const now = new Date("2026-11-01T10:00:00+05:30");

const price = (slug: string, size: string) =>
  catalog.products.find((p) => p.slug === slug)!.variants.find((v) => v.size === size)!.pricePaise;

const coupon = (over: Partial<Coupon> = {}): Coupon => ({
  code: "FIRST10",
  kind: "pct",
  value: 10,
  minOrderPaise: 50000,
  maxDiscountPaise: null,
  sizes: null,
  description: "10% off",
  startsAt: null,
  endsAt: null,
  maxUses: null,
  used: 0,
  active: true,
  ...over,
});

const q = (input: QuoteInput, c?: Coupon | null, cat: Catalog = catalog) => quote(input, { catalog: cat, coupon: c, now });

describe("seed catalogue", () => {
  it("has 10 oils; priced packs have MRP at or above price and an image on disk", () => {
    expect(live.products).toHaveLength(10);
    expect(live.products.filter((p) => p.variants.length).length).toBeGreaterThanOrEqual(6); // the rest show "Coming soon"
    for (const p of live.products) {
      for (const v of p.variants) {
        expect(v.size).not.toBe("200ml"); // no 200 ml pack
        expect(v.mrpPaise).toBeGreaterThanOrEqual(v.pricePaise);
        expect(v.pricePaise % 100).toBe(0);
        expect(v.image && existsSync(join(process.cwd(), "public", v.image))).toBe(true);
      }
    }
  });
  it("marks 15 L tins and the four concept oils as AI concept images", () => {
    for (const p of live.products)
      for (const v of p.variants)
        expect(v.imageIsConcept).toBe(v.size === "15l" || ["niger-oil", "flaxseed-oil", "kalonji-oil", "badam-oil"].includes(p.slug));
  });
});

describe("basic totals and delivery", () => {
  it("prices one 1 L groundnut in a free-delivery zone", () => {
    const r = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: NEAR });
    expect(r.subtotalPaise).toBe(38000);
    expect(r.deliveryFeePaise).toBe(0);
    expect(r.totalPaise).toBe(38000);
    expect(r.codAllowed).toBe(true);
    expect(isOrderable(r)).toBe(true);
  });

  it("charges the zone fee below the free-delivery threshold and reports the shortfall", () => {
    const r = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: FAR });
    expect(r.deliveryFeePaise).toBe(4000);
    expect(r.totalPaise).toBe(42000);
    expect(r.freeDeliveryShortfallPaise).toBe(99900 - 38000);
  });

  it("gives free delivery at exactly the threshold", () => {
    const cat: Catalog = { ...catalog, settings: { ...catalog.settings, freeDeliveryOverPaise: 38000 } };
    const r = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: FAR }, undefined, cat);
    expect(r.deliveryFeePaise).toBe(0);
    expect(r.freeDeliveryShortfallPaise).toBe(0);
  });

  describe("free delivery by volume (5 L or the amount, whichever comes first)", () => {
    // Amount threshold out of reach, so only the volume decides.
    const byVolume: Catalog = { ...catalog, settings: { ...catalog.settings, freeDeliveryOverPaise: 10_000_000 } };

    it("charges the fee at 4.5 L and reports the litres still needed", () => {
      const r = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 4 }, { slug: "groundnut-oil", size: "500ml", qty: 1 }], pincode: FAR }, undefined, byVolume);
      expect(r.volumeMl).toBe(4500);
      expect(r.deliveryFeePaise).toBe(4000);
      expect(r.freeDeliveryShortfallMl).toBe(500);
    });

    it("is free at exactly 5 L, from one tin or from five bottles", () => {
      for (const lines of [[{ slug: "groundnut-oil", size: "5l" as const, qty: 1 }], [{ slug: "sesame-oil", size: "1l" as const, qty: 5 }]]) {
        const r = q({ lines, pincode: FAR }, undefined, byVolume);
        expect(r.volumeMl).toBe(5000);
        expect(r.deliveryFeePaise).toBe(0);
        expect(r.freeDeliveryShortfallMl).toBe(0);
        expect(r.freeDeliveryShortfallPaise).toBe(0);
      }
    });

    it("is still free on the amount alone, under 5 L", () => {
      const r = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 3 }], pincode: FAR });
      expect(r.volumeMl).toBe(3000);
      expect(r.merchandisePaise).toBeGreaterThanOrEqual(99900);
      expect(r.deliveryFeePaise).toBe(0);
    });
  });

  it("flags a missing or unserved pincode and blocks ordering", () => {
    const line = [{ slug: "groundnut-oil", size: "1l" as const, qty: 1 }];
    expect(q({ lines: line }).zoneProblem).toBe("missing_pincode");
    const r = q({ lines: line, pincode: "110001" });
    expect(r.zoneProblem).toBe("not_served");
    expect(r.codAllowed).toBe(false);
    expect(isOrderable(r)).toBe(false);
  });

  it("an empty cart costs nothing and is not orderable", () => {
    const r = q({ lines: [], pincode: FAR });
    expect(r.totalPaise).toBe(0);
    expect(r.deliveryFeePaise).toBe(0);
    expect(isOrderable(r)).toBe(false);
  });
});

describe("bundles", () => {
  it("picks the best rule for the quantity", () => {
    expect(bundlePctFor(1, catalog.bundles)).toBe(0);
    expect(bundlePctFor(2, catalog.bundles)).toBe(5);
    expect(bundlePctFor(3, catalog.bundles)).toBe(10);
    expect(bundlePctFor(9, catalog.bundles)).toBe(10);
  });

  it("discounts each line by its own quantity", () => {
    const r = q({
      lines: [
        { slug: "groundnut-oil", size: "1l", qty: 2 },
        { slug: "sesame-oil", size: "1l", qty: 1 },
      ],
      pincode: NEAR,
    });
    expect(r.bundleDiscountPaise).toBe(3800);
    expect(r.merchandisePaise).toBe(76000 - 3800 + price("sesame-oil", "1l"));
  });

  it("merges duplicate lines before applying bundles", () => {
    expect(mergeLines([
      { slug: "groundnut-oil", size: "1l", qty: 1 },
      { slug: "groundnut-oil", size: "1l", qty: 2 },
    ])).toEqual([{ slug: "groundnut-oil", size: "1l", qty: 3 }]);
    const r = q({
      lines: [
        { slug: "groundnut-oil", size: "1l", qty: 1 },
        { slug: "groundnut-oil", size: "1l", qty: 2 },
      ],
      pincode: NEAR,
    });
    expect(r.lines).toHaveLength(1);
    expect(r.bundleDiscountPaise).toBe(11400);
  });
});

describe("coupons", () => {
  const twoLitres = [{ slug: "groundnut-oil", size: "1l" as const, qty: 2 }];

  it("applies after bundle savings (regression: v2 discounted the gross subtotal)", () => {
    const r = q({ lines: twoLitres, pincode: FAR, couponCode: "first10" }, coupon());
    expect(r.merchandisePaise).toBe(72200);
    expect(r.couponDiscountPaise).toBe(7200); // 10% of ₹722 = ₹72.20 → ₹72 (v2 gave ₹76)
    expect(r.deliveryFeePaise).toBe(4000);
    expect(r.totalPaise).toBe(72200 - 7200 + 4000);
  });

  it("checks the minimum against merchandise after bundles", () => {
    const r = q({ lines: twoLitres, pincode: NEAR, couponCode: "FIRST10" }, coupon({ minOrderPaise: 75000 }));
    expect(r.coupon).toMatchObject({ ok: false, reason: "below_minimum", minOrderPaise: 75000 });
    expect(r.couponDiscountPaise).toBe(0);
    expect(isOrderable(r)).toBe(false);
  });

  it("applies a flat coupon", () => {
    const r = q({ lines: twoLitres, pincode: NEAR, couponCode: "KARTHIKA" }, coupon({ code: "KARTHIKA", kind: "flat", value: 7500, minOrderPaise: 0 }));
    expect(r.couponDiscountPaise).toBe(7500);
  });

  it("limits a size-scoped coupon to tins", () => {
    const tin5 = coupon({ code: "TIN5", value: 5, minOrderPaise: 150000, sizes: ["5l", "15l"] });
    const r = q({
      lines: [
        { slug: "groundnut-oil", size: "1l", qty: 1 },
        { slug: "groundnut-oil", size: "5l", qty: 1 },
      ],
      pincode: NEAR,
      couponCode: "TIN5",
    }, tin5);
    expect(r.couponDiscountPaise).toBe(Math.round(price("groundnut-oil", "5l") * 0.05 / 100) * 100);

    const noTins = q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 5 }], pincode: NEAR, couponCode: "TIN5" }, tin5);
    expect(noTins.coupon).toMatchObject({ ok: false, reason: "no_eligible_items" });
  });

  it("caps a percentage coupon and never discounts more than the base", () => {
    expect(q({ lines: twoLitres, pincode: NEAR, couponCode: "X" }, coupon({ code: "X", minOrderPaise: 0, maxDiscountPaise: 5000 })).couponDiscountPaise).toBe(5000);
    expect(q({ lines: twoLitres, pincode: NEAR, couponCode: "X" }, coupon({ code: "X", kind: "flat", value: 10_000_000, minOrderPaise: 0 })).totalPaise).toBe(0);
  });

  it.each([
    ["not_found", null],
    ["inactive", coupon({ active: false })],
    ["not_started", coupon({ startsAt: "2026-12-01T00:00:00+05:30" })],
    ["expired", coupon({ endsAt: "2026-11-01T00:00:00+05:30" })],
    ["used_up", coupon({ maxUses: 100, used: 100 })],
  ] as const)("rejects a coupon that is %s", (reason, c) => {
    const r = q({ lines: twoLitres, pincode: NEAR, couponCode: "FIRST10" }, c);
    expect(r.coupon).toMatchObject({ ok: false, reason });
    expect(r.couponDiscountPaise).toBe(0);
  });

  it("a coupon can drop the order below free delivery", () => {
    const cat: Catalog = { ...catalog, settings: { ...catalog.settings, freeDeliveryOverPaise: 70000 } };
    const r = q({ lines: twoLitres, pincode: FAR, couponCode: "FIRST10" }, coupon(), cat);
    expect(r.deliveryFeePaise).toBe(4000);
  });
});

describe("rounding", () => {
  it("keeps every discount and total in whole rupees", () => {
    for (const p of catalog.products)
      for (const v of p.variants)
        for (const qty of [1, 2, 3, 7]) {
          const r = q({ lines: [{ slug: p.slug, size: v.size, qty }], pincode: FAR, couponCode: "FIRST10" }, coupon({ minOrderPaise: 0 }));
          expect(r.bundleDiscountPaise % 100).toBe(0);
          expect(r.couponDiscountPaise % 100).toBe(0);
          expect(r.totalPaise % 100).toBe(0);
        }
  });

  it("rounds a 5% bundle on two 5 L tins to the nearest rupee", () => {
    const r = q({ lines: [{ slug: "groundnut-oil", size: "5l", qty: 2 }], pincode: NEAR });
    expect(r.bundleDiscountPaise).toBe(18100); // ₹180.50 → ₹181
    expect(r.totalPaise).toBe(361000 - 18100);
  });
});

describe("cash on delivery limit", () => {
  it("turns COD off above the limit", () => {
    const r = q({ lines: [{ slug: "groundnut-oil", size: "15l", qty: 1 }], pincode: NEAR });
    expect(r.totalPaise).toBeGreaterThan(0);
    const big = q({ lines: [{ slug: "groundnut-oil", size: "15l", qty: 2 }], pincode: NEAR });
    expect(big.totalPaise).toBeGreaterThan(500000);
    expect(big.codAllowed).toBe(false);
    expect(isOrderable(big)).toBe(true); // can still pay online
  });

  it("respects zones that do not allow COD", () => {
    const cat: Catalog = { ...catalog, zones: catalog.zones.map((z) => ({ ...z, codOk: z.pincode !== FAR })) };
    expect(q({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1 }], pincode: FAR }, undefined, cat).codAllowed).toBe(false);
  });
});

describe("line problems", () => {
  it.each([
    [{ slug: "olive-oil", size: "1l", qty: 1 }, "unknown_product"],
    [{ slug: "groundnut-oil", size: "200ml", qty: 1 }, "unknown_size"],
    [{ slug: "groundnut-oil", size: "1l", qty: 0 }, "bad_qty"],
    [{ slug: "groundnut-oil", size: "1l", qty: 1.5 }, "bad_qty"],
    [{ slug: "groundnut-oil", size: "1l", qty: 100 }, "bad_qty"],
  ] as const)("rejects %o as %s", (line, reason) => {
    const r = q({ lines: [line], pincode: NEAR });
    expect(r.problems).toEqual([expect.objectContaining({ reason })]);
    expect(r.lines).toHaveLength(0);
    expect(isOrderable(r)).toBe(false);
  });

  it("checks tracked stock", () => {
    const withStock = (stock: number): Catalog => ({
      ...catalog,
      products: catalog.products.map((p) =>
        p.slug !== "groundnut-oil" ? p : { ...p, variants: p.variants.map((v) => (v.size === "1l" ? { ...v, stock } : v)) },
      ),
    });
    const line = [{ slug: "groundnut-oil", size: "1l" as const, qty: 3 }];
    expect(q({ lines: line, pincode: NEAR }, undefined, withStock(0)).problems[0]).toMatchObject({ reason: "out_of_stock" });
    expect(q({ lines: line, pincode: NEAR }, undefined, withStock(2)).problems[0]).toMatchObject({ reason: "short_stock", available: 2 });
    expect(q({ lines: line, pincode: NEAR }, undefined, withStock(3)).problems).toHaveLength(0);
  });
});
