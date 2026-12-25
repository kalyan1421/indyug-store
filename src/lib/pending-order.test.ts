import { describe, expect, it, vi } from "vitest";
import { inLang } from "@/i18n/checkout";
import { payState } from "./order-status";
import { codProblem, pendingProblem, resumePayment, switchErrorMessage, switchToCod, type PendingDeps, type PendingOrder } from "./pending-order";
import { testCatalog } from "./test-catalog";

const ID = "11111111-1111-1111-1111-111111111111";
const item = { name: "Groundnut Oil", size: "1l", qty: 1, unitPaise: 38000, now: { pricePaise: 38000, stock: null as number | null } };
const base: PendingOrder = {
  id: ID,
  number: "IY-1023",
  status: "pending_payment",
  totalPaise: 38000,
  name: "Lakshmi",
  phone: "+919876543210",
  email: null,
  pincode: "500074",
  razorpayOrderId: "order_1",
  items: [item],
};

function deps(order: PendingOrder | null = base, over: Partial<PendingDeps> = {}) {
  return {
    load: vi.fn(async () => order),
    loadCatalog: vi.fn(async () => testCatalog),
    razorpayPayments: vi.fn(async () => []),
    recordPayment: vi.fn(async () => ({ outcome: "placed" })),
    createRazorpayOrder: vi.fn(async () => ({ id: "order_NEW" })),
    attachRazorpayOrder: vi.fn(async () => {}),
    switchToCod: vi.fn(async () => {}),
    razorpayKeyId: "rzp_test_abc",
    ...over,
  } satisfies PendingDeps;
}
const payment = (status: string) => ({ id: "pay_1", order_id: "order_1", amount: 38000, status, method: "upi" });

describe("resumePayment", () => {
  it("opens the same Razorpay order again", async () => {
    const d = deps();
    const r = await resumePayment(ID, d);
    expect(r).toMatchObject({ ok: true, state: "pay", razorpay: { orderId: "order_1", amount: 38000, contact: "+919876543210" } });
    expect(d.createRazorpayOrder).not.toHaveBeenCalled();
  });
  it("creates the Razorpay order when the first try never got one", async () => {
    const d = deps({ ...base, razorpayOrderId: null });
    expect(await resumePayment(ID, d)).toMatchObject({ state: "pay", razorpay: { orderId: "order_NEW" } });
    expect(d.attachRazorpayOrder).toHaveBeenCalledWith(ID, "order_NEW");
  });
  it("records a payment that already went through instead of asking again", async () => {
    const d = deps(base, { razorpayPayments: async () => [payment("failed"), payment("captured")] });
    expect(await resumePayment(ID, d)).toEqual({ ok: true, state: "paid" });
    expect(d.recordPayment).toHaveBeenCalledWith(expect.objectContaining({ razorpayOrderId: "order_1", paymentId: "pay_1", status: "captured" }));
  });
  it("waits for a payment that is only authorised", async () => {
    expect(await resumePayment(ID, deps(base, { razorpayPayments: async () => [payment("authorized")] }))).toEqual({ ok: true, state: "confirming" });
  });
  it("lets the customer pay again after an authorised payment went back", async () => {
    const d = deps(base, { razorpayPayments: async () => [payment("refunded")] });
    expect(await resumePayment(ID, d)).toMatchObject({ state: "pay" });
    expect(d.recordPayment).toHaveBeenCalledWith(expect.objectContaining({ status: "refunded" }));
  });
  it("carries on when Razorpay can't be asked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const d = deps(base, { razorpayPayments: async () => Promise.reject(new Error("timeout")) });
    expect(await resumePayment(ID, d)).toMatchObject({ state: "pay" });
  });
  it("doesn't take money for something that has sold out", async () => {
    const d = deps({ ...base, items: [{ ...item, now: { pricePaise: 38000, stock: 0 } }] });
    expect(await resumePayment(ID, d)).toMatchObject({ ok: false, message: expect.stringContaining("Groundnut Oil 1 L has sold out") });
  });
  it("reports an order that is already placed, cancelled or missing", async () => {
    expect(await resumePayment(ID, deps({ ...base, status: "confirmed" }))).toEqual({ ok: true, state: "placed" });
    expect(await resumePayment(ID, deps({ ...base, status: "cancelled" }))).toMatchObject({ ok: false });
    expect(await resumePayment(ID, deps(null))).toMatchObject({ ok: false });
  });
});

describe("switchToCod", () => {
  it("switches an unpaid order", async () => {
    const d = deps();
    expect(await switchToCod(ID, d)).toEqual({ ok: true, state: "placed" });
    expect(d.switchToCod).toHaveBeenCalledWith(ID);
  });
  it.each(["captured", "authorized"])("never switches when Razorpay has a payment (%s)", async (status) => {
    const d = deps(base, { razorpayPayments: async () => [payment(status)] });
    const r = await switchToCod(ID, d);
    expect(r).toMatchObject(status === "captured" ? { ok: true, state: "paid" } : { ok: false });
    expect(d.switchToCod).not.toHaveBeenCalled();
  });
  it("keeps the shop's limit for customers but not for the team", async () => {
    const big = { ...base, totalPaise: testCatalog.settings.codLimitPaise + 100 };
    const d = deps(big);
    expect(await switchToCod(ID, d)).toMatchObject({ ok: false, message: expect.stringContaining("up to ₹") });
    expect(d.switchToCod).not.toHaveBeenCalled();
    expect(await switchToCod(ID, d, { team: true })).toEqual({ ok: true, state: "placed" });
  });
  it("keeps the agreed price for the team, not for customers", async () => {
    const changed = { ...base, items: [{ ...item, now: { pricePaise: 40000, stock: null } }] };
    expect(await switchToCod(ID, deps(changed))).toMatchObject({ ok: false, message: expect.stringContaining("price of Groundnut Oil 1 L") });
    expect(await switchToCod(ID, deps(changed), { team: true })).toMatchObject({ ok: true });
  });
  it("passes on what the database refuses", async () => {
    const d = deps(base, { switchToCod: async () => Promise.reject({ message: "out_of_stock: Groundnut Oil 1l" }) });
    expect(await switchToCod(ID, d)).toMatchObject({ ok: false, message: expect.stringContaining("has sold out") });
  });
});

it("every customer message has Telugu", () => {
  const gone = { ...item, now: null };
  const messages = [
    pendingProblem([gone])!,
    pendingProblem([{ ...item, now: { pricePaise: 38000, stock: 0 } }])!,
    pendingProblem([{ ...item, now: { pricePaise: 1, stock: null } }])!,
    codProblem({ pincode: "999999", totalPaise: 1 }, testCatalog)!,
    codProblem({ pincode: "500074", totalPaise: 99999999 }, testCatalog)!,
    ...["order_not_waiting: placed", "payment_in_progress", "out_of_stock: X 1l", "coupon_used_up: A", "boom"].map((m) => switchErrorMessage({ message: m })),
  ];
  for (const m of messages) expect(inLang(m, "te"), m).toMatch(/[\u0C00-\u0C7F]/);
});

describe("payState", () => {
  it.each([
    ["cod", "placed", [], "cod"],
    ["razorpay", "pending_payment", [], "unpaid"],
    ["razorpay", "pending_payment", ["failed"], "unpaid"],
    ["razorpay", "pending_payment", ["authorized"], "confirming"],
    ["razorpay", "placed", ["captured"], "paid"],
    ["razorpay", "delivered", [], "paid"],
    ["razorpay", "cancelled", ["failed"], "unpaid"],
    ["razorpay", "cancelled", ["captured"], "paid"],
  ] as const)("%s, %s, %j → %s", (method, status, payments, out) => expect(payState(method, status, [...payments])).toBe(out));
});
