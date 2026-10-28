"use server";

import { getCoupon, getLiveCatalog } from "@/lib/catalog";
import { couponMessage, placeOrder, type CheckoutInput, type PlaceOrderResult } from "@/lib/orders";
import { orderDeps, recordPayment } from "@/lib/orders.server";
import { quote, type CartLineInput } from "@/lib/pricing";
import { fetchPayment, razorpayConfig, verifyPaymentSignature } from "@/lib/razorpay";

export async function placeOrderAction(input: Partial<CheckoutInput>): Promise<PlaceOrderResult> {
  try {
    return await placeOrder(input, orderDeps());
  } catch (e) {
    console.error("placeOrder failed", e);
    return { ok: false, message: "We couldn't place the order. Please try again, or WhatsApp us your basket." };
  }
}

export type CouponCheck =
  | { ok: true; code: string; discountPaise: number; message: string }
  | { ok: false; message: string };

/** Checks a coupon against the live basket so the summary can show the saving before ordering. */
export async function checkCouponAction(code: string, lines: CartLineInput[], pincode: string): Promise<CouponCheck> {
  const c = String(code ?? "").trim().toUpperCase().slice(0, 30);
  if (!c) return { ok: false, message: "Enter a coupon code." };
  const catalog = await getLiveCatalog();
  if (!catalog) return { ok: false, message: "Coupons work once online ordering is switched on." };
  const q = quote({ lines: Array.isArray(lines) ? lines.slice(0, 30) : [], pincode, couponCode: c }, { catalog, coupon: await getCoupon(c), now: new Date() });
  if (!q.coupon) return { ok: false, message: "Enter a coupon code." };
  if (!q.coupon.ok) return { ok: false, message: couponMessage(q.coupon.reason, q.coupon.minOrderPaise) };
  return { ok: true, code: q.coupon.code, discountPaise: q.coupon.discountPaise, message: q.coupon.description || "Coupon applied." };
}

export type ConfirmResult = { ok: boolean; status: "placed" | "pending" | "failed"; message?: string };

/** Razorpay checkout handler → verify the signature, then record what Razorpay says about the payment. */
export async function confirmPaymentAction(p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }): Promise<ConfirmResult> {
  if (!razorpayConfig()) return { ok: false, status: "failed", message: "Online payment isn't set up." };
  if (!verifyPaymentSignature(p.razorpay_order_id, p.razorpay_payment_id, p.razorpay_signature))
    return { ok: false, status: "failed", message: "We couldn't verify this payment. If money was taken, WhatsApp us and we'll sort it out." };
  try {
    const pay = await fetchPayment(p.razorpay_payment_id);
    if (pay.order_id !== p.razorpay_order_id) return { ok: false, status: "failed", message: "Payment and order don't match." };
    const r = await recordPayment({ razorpayOrderId: pay.order_id, paymentId: pay.id, amount: pay.amount, status: pay.status, method: pay.method, raw: pay });
    if (r.outcome === "placed" || r.outcome === "already_placed" || r.outcome === "paid_needs_attention") return { ok: true, status: "placed" };
    if (r.outcome === "noted") return { ok: true, status: "pending" }; // authorised, waiting for capture (webhook finishes it)
    return { ok: false, status: "failed", message: "The payment didn't go through. You can try again or choose cash on delivery." };
  } catch (e) {
    console.error("confirmPayment failed", e);
    // The signed webhook will still record it; show the order as being confirmed.
    return { ok: true, status: "pending" };
  }
}
