import { recordPayment } from "@/lib/orders.server";
import { verifyWebhookSignature } from "@/lib/razorpay";

// Razorpay → Settings → Webhooks: https://<api-host>/razorpay/webhook
// Events: payment.authorized, payment.captured, payment.failed, order.paid. Secret: RAZORPAY_WEBHOOK_SECRET.
// Razorpay retries non-2xx responses, and record_payment is idempotent, so retries are safe.

type PaymentEntity = { id: string; order_id: string; amount: number; status: string; method?: string };

const HANDLED = new Set(["payment.authorized", "payment.captured", "payment.failed", "order.paid"]);

export async function handleRazorpayWebhook(req: Request): Promise<Response> {
  const raw = await req.text(); // the signature covers the exact bytes
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return Response.json({ error: "bad signature" }, { status: 400 });
  }

  let event: { event?: string; payload?: { payment?: { entity?: PaymentEntity } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const pay = event.payload?.payment?.entity;
  if (!event.event || !HANDLED.has(event.event) || !pay?.id || !pay.order_id) {
    return Response.json({ ok: true, ignored: event.event ?? "unknown" });
  }

  try {
    const r = await recordPayment({ razorpayOrderId: pay.order_id, paymentId: pay.id, amount: pay.amount, status: pay.status, method: pay.method, raw: pay });
    return Response.json({ ok: true, outcome: r.outcome });
  } catch (e) {
    console.error("razorpay webhook failed", e);
    return Response.json({ error: "temporary failure" }, { status: 500 }); // Razorpay will retry
  }
}
