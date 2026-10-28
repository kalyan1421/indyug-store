// Loads Razorpay's checkout.js on demand and opens the payment window for a server-created order.
// https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/build-integration/

type SuccessResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; close: () => void; on: (event: "payment.failed", cb: (r: { error: { description?: string } }) => void) => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

export type RazorpayHandle = { close: () => void };

let loading: Promise<RazorpayCtor> | null = null;
function loadScript(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("razorpay missing")));
    s.onerror = () => {
      loading = null;
      reject(new Error("razorpay script failed"));
    };
    document.head.append(s);
  });
  return loading;
}

export async function openRazorpay(
  o: { keyId: string; orderId: string; amount: number; name: string; contact: string; email?: string },
  cb: { onSuccess: (r: SuccessResponse) => void; onDismiss: () => void; onFailed: (reason: string) => void },
): Promise<RazorpayHandle> {
  const Razorpay = await loadScript();
  const rzp = new Razorpay({
    key: o.keyId,
    order_id: o.orderId,
    amount: o.amount,
    currency: "INR",
    name: "INDYUG Cold Pressed Oils",
    description: "Cold pressed oils, L.B. Nagar",
    image: "/brand/indyug-mark.png",
    prefill: { name: o.name, contact: o.contact, email: o.email },
    theme: { color: "#164f4b" },
    handler: cb.onSuccess,
    modal: { ondismiss: cb.onDismiss, confirm_close: true },
  });
  rzp.on("payment.failed", (r) => cb.onFailed(r.error?.description ?? "declined"));
  rzp.open();
  return rzp;
}
