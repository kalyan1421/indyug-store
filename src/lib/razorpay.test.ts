import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature } from "./razorpay";

const hmac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");

describe("verifyPaymentSignature", () => {
  it("accepts Razorpay's order_id|payment_id signature and rejects anything else", () => {
    const sig = hmac("key_secret", "order_ABC|pay_123");
    expect(verifyPaymentSignature("order_ABC", "pay_123", sig, "key_secret")).toBe(true);
    expect(verifyPaymentSignature("order_ABC", "pay_999", sig, "key_secret")).toBe(false);
    expect(verifyPaymentSignature("order_ABC", "pay_123", sig, "other_secret")).toBe(false);
    expect(verifyPaymentSignature("order_ABC", "pay_123", "", "key_secret")).toBe(false);
    expect(verifyPaymentSignature("order_ABC", "pay_123", sig, undefined)).toBe(false);
  });
});

describe("verifyWebhookSignature", () => {
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1" } } } });
  it("accepts a body signed with the webhook secret", () => {
    expect(verifyWebhookSignature(body, hmac("wh_secret", body), "wh_secret")).toBe(true);
  });
  it("rejects a changed body, a missing header or a missing secret", () => {
    expect(verifyWebhookSignature(body + " ", hmac("wh_secret", body), "wh_secret")).toBe(false);
    expect(verifyWebhookSignature(body, null, "wh_secret")).toBe(false);
    expect(verifyWebhookSignature(body, hmac("wh_secret", body), undefined)).toBe(false);
  });
});

describe("createRazorpayOrder", () => {
  it("posts amount in paise with basic auth", async () => {
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", "rzp_test_key");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "secret");
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "order_X", amount: 72200, currency: "INR", receipt: "IY-1001", status: "created" })));
    const o = await createRazorpayOrder({ amountPaise: 72200, receipt: "IY-1001" }, fetcher as unknown as typeof fetch);
    expect(o.id).toBe("order_X");
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/orders");
    expect(JSON.parse(String(init.body))).toMatchObject({ amount: 72200, currency: "INR", receipt: "IY-1001" });
    expect((init.headers as Record<string, string>).Authorization).toBe("Basic " + Buffer.from("rzp_test_key:secret").toString("base64"));
    vi.unstubAllEnvs();
  });
});
