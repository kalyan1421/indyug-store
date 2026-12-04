// A fixed catalogue for pricing and order tests. It is the seed with groundnut and sesame packs pinned to
// fixed prices, so the arithmetic in the tests stays the same when the real prices in the seed change.

import seed from "@/data/catalog.seed.json";
import type { Catalog, PackSize, Variant } from "./types";

const PINNED: Record<string, [PackSize, number, number][]> = {
  // size, price paise, MRP paise
  "groundnut-oil": [
    ["500ml", 20500, 23000],
    ["1l", 38000, 42500],
    ["5l", 180500, 202000],
    ["15l", 524500, 587500],
  ],
  "sesame-oil": [
    ["500ml", 28000, 31500],
    ["1l", 52000, 58000],
    ["5l", 247000, 276500],
  ],
};

const base = seed as Catalog;

export const testCatalog: Catalog = {
  ...base,
  // The old rule (free from ₹999 or 5 L) keeps both thresholds under test; the live seed uses 5 L only.
  settings: { ...base.settings, freeDeliveryOverPaise: 99900, freeDeliveryMinMl: 5000 },
  products: base.products.map((p) => {
    const pinned = PINNED[p.slug];
    if (!pinned) return p;
    const image = (size: PackSize) => p.variants.find((v) => v.size === size)?.image ?? p.variants[0]?.image ?? null;
    const variants: Variant[] = pinned.map(([size, pricePaise, mrpPaise]) => ({
      size,
      pricePaise,
      mrpPaise,
      image: image(size),
      imageIsConcept: size === "15l",
      stock: null,
    }));
    return { ...p, variants };
  }),
};
