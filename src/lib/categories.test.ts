import { describe, expect, it } from "vitest";
import { inCategory, isOil, OILS, OTHER } from "./categories";
import type { PackSize, Product } from "./types";

const product = (sizes: PackSize[], categories: string[] = []): Product =>
  ({ slug: "x", name: "X", categories, variants: sizes.map((size) => ({ size, pricePaise: 100, mrpPaise: 100, image: null, imageIsConcept: false, stock: null })) }) as unknown as Product;

describe("shop tabs", () => {
  it("treats ml/L packs as oil and g/kg/piece packs as other products", () => {
    expect(isOil(product(["500ml", "1l"]))).toBe(true);
    expect(isOil(product(["500g", "1kg"]))).toBe(false);
    expect(isOil(product(["1pc"]))).toBe(false);
  });

  it("counts a product with no packs yet as an oil (Coming soon cards)", () => {
    expect(isOil(product([]))).toBe(true);
  });

  it("filters by the built-in tabs and by admin categories", () => {
    const oil = product(["1l"], ["cooking"]);
    const jaggery = product(["1kg"], ["cooking"]);
    expect([oil, jaggery].filter((p) => inCategory(p, OILS))).toEqual([oil]);
    expect([oil, jaggery].filter((p) => inCategory(p, OTHER))).toEqual([jaggery]);
    expect([oil, jaggery].filter((p) => inCategory(p, "cooking"))).toEqual([oil, jaggery]);
    expect([oil, jaggery].filter((p) => inCategory(p, "all"))).toEqual([oil, jaggery]);
    expect(inCategory(oil, "hair-skin")).toBe(false);
  });
});
