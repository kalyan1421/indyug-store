import { describe, expect, it, vi } from "vitest";
import seed from "@/data/catalog.seed.json";
import { dbErrorMessage, normalisePhone, placeOrder, validateCheckout, type CheckoutInput, type OrderDeps } from "./orders";
import type { Catalog, Coupon } from "./types";

const catalog = seed as Catalog;
const now = new Date("2026-11-01T10:00:00+05:30");

const form = (over: Partial<CheckoutInput> = {}): Partial<CheckoutInput> => ({
  lines: [{ slug: "groundnut-oil", size: "1l", qty: 2 }],
  name: "Lakshmi",
  phone: "98765 43210",
  address: "Flat 2, Road 4, Kothapet",
  pincode: "500074",
  slot: "Morning 9–12",
  payment: "cod",
  ...over,
});

function deps(over: Partial<OrderDeps> = {}): OrderDeps & { createOrder: ReturnType<typeof vi.fn> } {
  return {
    loadCatalog: async () => catalog,
    getCoupon: async () => null,
    createOrder: vi.fn(async () => ({ id: "11111111-1111-1111-1111-111111111111", number: "IY-1001" })),
    attachRazorpayOrder: vi.fn(async () => {}),
    createRazorpayOrder: vi.fn(async () => ({ id: "order_RZP1" })),
    razorpayKeyId: "rzp_test_abc",
    now,
    ...over,
  } as OrderDeps & { createOrder: ReturnType<typeof vi.fn> };
}

describe("normalisePhone", () => {
  it.each([
    ["98765 43210", "+919876543210"],
    ["+91 98765-43210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["919876543210", "+919876543210"],
  ])("%s → %s", (raw, out) => expect(normalisePhone(raw)).toBe(out));
  it.each(["12345", "5876543210", "98765432101", "abc"])("rejects %s", (raw) => expect(normalisePhone(raw)).toBeNull());
});

describe("validateCheckout", () => {
  it("flags each missing field", () => {
    const { errors, input } = validateCheckout({ lines: [], phone: "1", pincode: "5000", slot: "Midnight" });
    expect(input).toBeUndefined();
    expect(Object.keys(errors).sort()).toEqual(["address", "lines", "name", "payment", "phone", "pincode", "slot"]);
  });
  it("cleans and upper-cases the coupon, strips control characters", () => {
    const { input } = validateCheckout(form({ couponCode: " first10 ", name: "Lak\u0000shmi " }));
    expect(input?.couponCode).toBe("FIRST10");
    expect(input?.name).toBe("Lak shmi");
  });
  it("rejects bad quantities", () => {
    expect(validateCheckout(form({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 0 }] })).errors.lines).toBeTruthy();
    expect(validateCheckout(form({ lines: [{ slug: "groundnut-oil", size: "1l", qty: 1.5 }] })).errors.lines).toBeTruthy();
  });
});

describe("placeOrder", () => {
  it("creates a COD order priced on the server", async () => {
    const d = deps();
    const r = await placeOrder(form(), d);
    expect(r).toMatchObject({ ok: true, payment: "cod", number: "IY-1001" });
    const payload = d.createOrder.mock.calls[0][0];
    expect(payload).toMatchObject({
      phone: "+919876543210",
      payment_method: "cod",
      subtotal_paise: 76000,
      bundle_discount_paise: 3800,
      total_paise: 72200,
      items: [{ slug: "groundnut-oil", size: "1l", qty: 2, unit_paise: 38000, bundle_discount_paise: 3800 }],
    });
    expect(d.createRazorpayOrder).not.toHaveBeenCalled();
  });

  it("keeps a valid delivery pin and drops a bad one", async () => {
    const d = deps();
    await placeOrder(form({ lat: 17.3501, lng: 78.5512 }), d);
    expect(d.createOrder.mock.calls[0][0]).toMatchObject({ delivery_lat: 17.3501, delivery_lng: 78.5512 });
    await placeOrder(form({ lat: 51.5, lng: -0.1 }), d);
    expect(d.createOrder.mock.calls[1][0]).toMatchObject({ delivery_lat: null, delivery_lng: null });
  });

  it("ignores any price the browser might send", async () => {
    const d = deps();
    await placeOrder({ ...form(), lines: [{ slug: "groundnut-oil", size: "1l", qty: 1, unitPaise: 1 } as never] }, d);
    expect(d.createOrder.mock.calls[0][0].items[0].unit_paise).toBe(38000);
  });

  it("starts a Razorpay order for online payment and links it", async () => {
    const d = deps();
    const r = await placeOrder(form({ payment: "online" }), d);
    expect(r).toMatchObject({ ok: true, payment: "online", razorpay: { keyId: "rzp_test_abc", orderId: "order_RZP1", amount: 72200 } });
    expect(d.createRazorpayOrder).toHaveBeenCalledWith(expect.objectContaining({ amountPaise: 72200, receipt: "IY-1001" }));
    expect(d.attachRazorpayOrder).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111", "order_RZP1");
  });

  it("refuses online payment when Razorpay isn't set up", async () => {
    const r = await placeOrder(form({ payment: "online" }), deps({ razorpayKeyId: null }));
    expect(r).toMatchObject({ ok: false, errors: { payment: expect.any(String) } });
  });

  it("refuses COD above the limit", async () => {
    const d = deps();
    const r = await placeOrder(form({ lines: [{ slug: "groundnut-oil", size: "15l", qty: 2 }] }), d);
    expect(r).toMatchObject({ ok: false, errors: { payment: expect.stringContaining("₹5000") } });
    expect(d.createOrder).not.toHaveBeenCalled();
  });

  it("refuses an unserved pincode", async () => {
    const r = await placeOrder(form({ pincode: "110001" }), deps());
    expect(r).toMatchObject({ ok: false, errors: { pincode: expect.stringContaining("don't deliver") } });
  });

  it("applies a valid coupon and refuses an invalid one", async () => {
    const coupon: Coupon = {
      code: "FIRST10", kind: "pct", value: 10, minOrderPaise: 50000, maxDiscountPaise: null, sizes: null,
      description: "", startsAt: null, endsAt: null, maxUses: null, used: 0, active: true,
    };
    const d = deps({ getCoupon: async () => coupon });
    await placeOrder(form({ couponCode: "first10" }), d);
    expect(d.createOrder.mock.calls[0][0]).toMatchObject({ coupon_code: "FIRST10", coupon_discount_paise: 7200, total_paise: 65000 });

    const r = await placeOrder(form({ couponCode: "NOPE" }), deps());
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining("recognise") });
  });

  it("explains a database refusal", async () => {
    const r = await placeOrder(form(), deps({ createOrder: async () => { throw new Error("out_of_stock: Groundnut Oil 1l"); } }));
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining("Groundnut Oil 1l just sold out") });
  });

  it("falls back to WhatsApp when the store isn't connected", async () => {
    const r = await placeOrder(form(), deps({ loadCatalog: async () => null }));
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining("WhatsApp") });
  });
});

describe("dbErrorMessage", () => {
  it("explains a first-order coupon used again", () => {
    expect(dbErrorMessage({ message: "coupon_first_order_only: FIRST10" })).toBe("This coupon is for first orders only. Remove it to place the order.");
  });
});
