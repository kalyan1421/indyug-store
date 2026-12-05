// The single source of order maths. The server runs it to create orders; the cart runs it
// to show totals. Pure: no I/O, all money in integer paise.
//
// Order of steps (fixes the v2 double discount):
//   1. line gross    = unit price × qty
//   2. bundle        = best bundle rule for that line's qty, % of the line gross
//   3. merchandise   = Σ gross − Σ bundle
//   4. coupon        = checked against merchandise; applies to merchandise, or to the
//                      net of eligible pack sizes when the coupon is size-scoped
//   5. delivery fee  = zone fee unless the order holds at least the free-delivery volume (5 L), or
//                      (merchandise − coupon) ≥ the free-delivery amount when that amount is set (0 = off)
//   6. total         = merchandise − coupon + delivery
//   7. COD allowed   = zone allows COD and total ≤ COD limit

import { PACK_SIZES } from "./sizes";
import type { Catalog, Coupon, PackSize, StoreSettings, Zone } from "./types";

export type CartLineInput = { slug: string; size: PackSize; qty: number };

export type PricedLine = {
  slug: string;
  name: string;
  size: PackSize;
  qty: number;
  unitPaise: number;
  grossPaise: number;
  bundlePct: number;
  bundleDiscountPaise: number;
  netPaise: number;
};

export type LineProblem = {
  slug: string;
  size: PackSize;
  reason: "unknown_product" | "unknown_size" | "bad_qty" | "out_of_stock" | "short_stock";
  available?: number;
};

export type CouponResult =
  | { code: string; ok: true; discountPaise: number; description: string }
  | {
      code: string;
      ok: false;
      reason: "not_found" | "inactive" | "not_started" | "expired" | "used_up" | "below_minimum" | "no_eligible_items";
      minOrderPaise?: number;
    };

export type Quote = {
  lines: PricedLine[];
  problems: LineProblem[];
  subtotalPaise: number; // Σ gross
  bundleDiscountPaise: number;
  merchandisePaise: number;
  coupon: CouponResult | null;
  couponDiscountPaise: number;
  zone: Zone | null;
  zoneProblem: "missing_pincode" | "not_served" | null;
  deliveryFeePaise: number;
  volumeMl: number; // oil in the order, for the free-delivery volume
  freeDeliveryShortfallPaise: number; // how much more to spend for free delivery; 0 if already free or the value rule is off
  freeDeliveryShortfallMl: number; // or how much more oil; 0 if already free
  totalPaise: number;
  codAllowed: boolean;
};

export type QuoteInput = {
  lines: CartLineInput[];
  pincode?: string | null;
  couponCode?: string | null;
};

export type QuoteContext = {
  catalog: Pick<Catalog, "products" | "zones" | "bundles" | "settings">;
  /** Coupon row looked up by the caller (server) for input.couponCode; undefined = not looked up. */
  coupon?: Coupon | null;
  now?: Date;
};

export const MAX_QTY = 99;

/** Pack volume in whole millilitres. */
export const packMl = (size: PackSize) => Math.round(PACK_SIZES[size].litres * 1000);

/** Free delivery from the order's volume (5 L), or from its value after discounts when that rule is on (> 0). */
export function deliveryIsFree(afterDiscountsPaise: number, volumeMl: number, settings: StoreSettings): boolean {
  const byValue = settings.freeDeliveryOverPaise > 0 && afterDiscountsPaise >= settings.freeDeliveryOverPaise;
  return byValue || volumeMl >= settings.freeDeliveryMinMl;
}

// Percentage discounts round to whole rupees so every total is payable in cash.
const pctOf = (paise: number, pct: number) => Math.round((paise * pct) / 100 / 100) * 100;

export function bundlePctFor(qty: number, bundles: Catalog["bundles"]): number {
  let best = 0;
  for (const b of bundles) if (qty >= b.minQty && b.pct > best) best = b.pct;
  return best;
}

/** Merge duplicate slug+size lines so bundles and stock checks see the real quantity. */
export function mergeLines(lines: CartLineInput[]): CartLineInput[] {
  const merged = new Map<string, CartLineInput>();
  for (const l of lines) {
    const key = `${l.slug}|${l.size}`;
    const prev = merged.get(key);
    merged.set(key, prev ? { ...prev, qty: prev.qty + l.qty } : { ...l });
  }
  return [...merged.values()];
}

export function checkCoupon(
  coupon: Coupon | null | undefined,
  code: string,
  merchandisePaise: number,
  lines: PricedLine[],
  now: Date,
): CouponResult {
  if (!coupon) return { code, ok: false, reason: "not_found" };
  if (!coupon.active) return { code: coupon.code, ok: false, reason: "inactive" };
  if (coupon.startsAt && now < new Date(coupon.startsAt)) return { code: coupon.code, ok: false, reason: "not_started" };
  if (coupon.endsAt && now >= new Date(coupon.endsAt)) return { code: coupon.code, ok: false, reason: "expired" };
  if (coupon.maxUses !== null && coupon.used >= coupon.maxUses) return { code: coupon.code, ok: false, reason: "used_up" };
  if (merchandisePaise < coupon.minOrderPaise)
    return { code: coupon.code, ok: false, reason: "below_minimum", minOrderPaise: coupon.minOrderPaise };

  const sizes = coupon.sizes;
  const basePaise = sizes ? lines.filter((l) => sizes.includes(l.size)).reduce((s, l) => s + l.netPaise, 0) : merchandisePaise;
  if (basePaise <= 0) return { code: coupon.code, ok: false, reason: "no_eligible_items" };

  let discount = coupon.kind === "pct" ? pctOf(basePaise, coupon.value) : coupon.value;
  if (coupon.maxDiscountPaise !== null) discount = Math.min(discount, coupon.maxDiscountPaise);
  discount = Math.min(discount, basePaise);
  return { code: coupon.code, ok: true, discountPaise: discount, description: coupon.description };
}

export function quote(input: QuoteInput, ctx: QuoteContext): Quote {
  const { catalog } = ctx;
  const lines: PricedLine[] = [];
  const problems: LineProblem[] = [];

  for (const l of mergeLines(input.lines)) {
    const product = catalog.products.find((p) => p.slug === l.slug);
    if (!product) {
      problems.push({ slug: l.slug, size: l.size, reason: "unknown_product" });
      continue;
    }
    const variant = product.variants.find((v) => v.size === l.size);
    if (!variant) {
      problems.push({ slug: l.slug, size: l.size, reason: "unknown_size" });
      continue;
    }
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY) {
      problems.push({ slug: l.slug, size: l.size, reason: "bad_qty" });
      continue;
    }
    if (variant.stock !== null && variant.stock < l.qty) {
      problems.push({
        slug: l.slug,
        size: l.size,
        reason: variant.stock === 0 ? "out_of_stock" : "short_stock",
        available: variant.stock,
      });
      continue;
    }
    const grossPaise = variant.pricePaise * l.qty;
    const bundlePct = bundlePctFor(l.qty, catalog.bundles);
    const bundleDiscountPaise = pctOf(grossPaise, bundlePct);
    lines.push({
      slug: product.slug,
      name: product.name,
      size: l.size,
      qty: l.qty,
      unitPaise: variant.pricePaise,
      grossPaise,
      bundlePct,
      bundleDiscountPaise,
      netPaise: grossPaise - bundleDiscountPaise,
    });
  }

  const subtotalPaise = lines.reduce((s, l) => s + l.grossPaise, 0);
  const bundleDiscountPaise = lines.reduce((s, l) => s + l.bundleDiscountPaise, 0);
  const merchandisePaise = subtotalPaise - bundleDiscountPaise;

  const code = input.couponCode?.trim().toUpperCase() || null;
  // The clock is read only for coupon checks (server side), so cart totals stay prerenderable.
  const coupon = code ? checkCoupon(ctx.coupon, code, merchandisePaise, lines, ctx.now ?? new Date()) : null;
  const couponDiscountPaise = coupon?.ok ? coupon.discountPaise : 0;

  const pin = input.pincode?.trim() || null;
  const zone = pin ? (catalog.zones.find((z) => z.pincode === pin) ?? null) : null;
  const zoneProblem = !pin ? "missing_pincode" : zone ? null : "not_served";

  const afterDiscounts = merchandisePaise - couponDiscountPaise;
  const volumeMl = lines.reduce((s, l) => s + packMl(l.size) * l.qty, 0);
  const { settings } = catalog;
  const qualifiesFree = deliveryIsFree(afterDiscounts, volumeMl, settings);
  const deliveryFeePaise = zone && lines.length && !qualifiesFree ? zone.feePaise : 0;
  const short = qualifiesFree || !lines.length;
  const freeDeliveryShortfallPaise = short || settings.freeDeliveryOverPaise <= 0 ? 0 : settings.freeDeliveryOverPaise - afterDiscounts;
  const freeDeliveryShortfallMl = short ? 0 : settings.freeDeliveryMinMl - volumeMl;

  const totalPaise = afterDiscounts + deliveryFeePaise;
  const codAllowed = !!zone && zone.codOk && totalPaise <= catalog.settings.codLimitPaise;

  return {
    lines,
    problems,
    subtotalPaise,
    bundleDiscountPaise,
    merchandisePaise,
    coupon,
    couponDiscountPaise,
    zone,
    zoneProblem,
    deliveryFeePaise,
    volumeMl,
    freeDeliveryShortfallPaise,
    freeDeliveryShortfallMl,
    totalPaise,
    codAllowed,
  };
}

/** True when the quote can become an order. */
export function isOrderable(q: Quote): boolean {
  return q.lines.length > 0 && q.problems.length === 0 && q.zoneProblem === null && (q.coupon === null || q.coupon.ok);
}
