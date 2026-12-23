import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Razorpay Standard Checkout. Orders are created on the server; the browser opens checkout.js with the
// order id; the payment is trusted only after a signature check (callback) or a signed webhook.
// Docs: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/

const API = "https://api.razorpay.com/v1";

export function razorpayConfig() {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret, testMode: keyId.startsWith("rzp_test_") };
}

export type RazorpayOrder = { id: string; amount: number; currency: "INR"; receipt: string; status: string };

export async function createRazorpayOrder(
  input: { amountPaise: number; receipt: string; notes?: Record<string, string> },
  fetcher: typeof fetch = fetch,
): Promise<RazorpayOrder> {
  const cfg = razorpayConfig();
  if (!cfg) throw new Error("razorpay_not_configured");
  const res = await fetcher(`${API}/orders`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount: input.amountPaise, currency: "INR", receipt: input.receipt, notes: input.notes }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`razorpay_order_failed: ${res.status} ${await res.text()}`);
  return res.json();
}

function safeEqualHex(expected: string, received: string) {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout callback: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret = process.env.RAZORPAY_KEY_SECRET) {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook: HMAC-SHA256 of the raw request body with the webhook secret (X-Razorpay-Signature). */
export function verifyWebhookSignature(rawBody: string, signature: string | null, secret = process.env.RAZORPAY_WEBHOOK_SECRET) {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Fetch a payment from Razorpay (used by the callback so we record the real amount and status). */
export async function fetchPayment(paymentId: string, fetcher: typeof fetch = fetch) {
  const cfg = razorpayConfig();
  if (!cfg) throw new Error("razorpay_not_configured");
  const res = await fetcher(`${API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: "Basic " + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64") },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`razorpay_payment_fetch_failed: ${res.status}`);
  return (await res.json()) as { id: string; order_id: string; amount: number; status: string; method: string };
}

export type OrderPayment = { id: string; order_id: string; amount: number; amount_refunded?: number; status: string; method?: string };

/** Every payment tried on a Razorpay order: used before asking for money again, and to see whether a cancelled order was refunded. */
export async function fetchOrderPayments(orderId: string, fetcher: typeof fetch = fetch): Promise<OrderPayment[]> {
  const cfg = razorpayConfig();
  if (!cfg) throw new Error("razorpay_not_configured");
  const res = await fetcher(`${API}/orders/${encodeURIComponent(orderId)}/payments`, {
    headers: { Authorization: "Basic " + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64") },
    cache: "no-store",
    signal: AbortSignal.timeout(8000), // a page or a customer is waiting
  });
  if (!res.ok) throw new Error(`razorpay_order_payments_failed: ${res.status}`);
  return ((await res.json()) as { items?: OrderPayment[] }).items ?? [];
}

export type PaymentStatus = "created" | "authorized" | "captured" | "failed" | "refunded";

export function toPaymentStatus(s: string): PaymentStatus {
  return (["created", "authorized", "captured", "failed", "refunded"] as const).find((x) => x === s) ?? "created";
}
