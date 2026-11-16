import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const recordPayment = vi.fn();
vi.mock("@/lib/orders.server", () => ({ recordPayment: (...a: unknown[]) => recordPayment(...a) }));

const { handleRazorpayWebhook: POST } = await import("./webhook");

const SECRET = "wh_test_secret";
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("hex");
const post = (body: string, signature: string | null = sign(body)) =>
  POST(new Request("http://x/api/razorpay/webhook", { method: "POST", body, headers: signature ? { "x-razorpay-signature": signature } : {} }));

const captured = JSON.stringify({
  event: "payment.captured",
  payload: { payment: { entity: { id: "pay_1", order_id: "order_1", amount: 72200, status: "captured", method: "upi" } } },
});

beforeEach(() => {
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", SECRET);
  recordPayment.mockReset();
});

describe("Razorpay webhook", () => {
  it("records a signed captured payment", async () => {
    recordPayment.mockResolvedValue({ order_id: "o1", outcome: "placed" });
    const res = await post(captured);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, outcome: "placed" });
    expect(recordPayment).toHaveBeenCalledWith(expect.objectContaining({ razorpayOrderId: "order_1", paymentId: "pay_1", amount: 72200, status: "captured" }));
  });

  it("rejects a bad or missing signature without touching the database", async () => {
    expect((await post(captured, "deadbeef")).status).toBe(400);
    expect((await post(captured, null)).status).toBe(400);
    expect((await post(captured.replace("72200", "100"), sign(captured))).status).toBe(400);
    expect(recordPayment).not.toHaveBeenCalled();
  });

  it("acknowledges events it doesn't handle", async () => {
    const body = JSON.stringify({ event: "refund.created", payload: {} });
    const res = await post(body);
    expect(res.status).toBe(200);
    expect(recordPayment).not.toHaveBeenCalled();
  });

  it("asks Razorpay to retry when the database fails", async () => {
    recordPayment.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await post(captured)).status).toBe(500);
  });
});
