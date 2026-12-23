"use server";

import { errorsInLang, inLang } from "@/i18n/checkout";
import { getCatalog, getCoupon, getLiveCatalog } from "@/lib/catalog";
import { isLocale, type Locale } from "@/lib/i18n";
import { couponMessage, normalisePhone, placeOrder, validateCheckout, type CheckoutInput, type PlaceOrderResult } from "@/lib/orders";
import { after } from "next/server";
import { sendOrderEmails } from "@/lib/email.server";
import { orderDeps, recordPayment, replacePendingOrder, setOrderLang } from "@/lib/orders.server";
import { quote, type CartLineInput } from "@/lib/pricing";
import { LIMITS, withinLimit } from "@/lib/rate-limit";
import { fetchPayment, razorpayConfig, verifyPaymentSignature } from "@/lib/razorpay";
import { authClient, authEnabled, currentUser } from "@/lib/supabase/auth";
import { serviceClient } from "@/lib/supabase/server";

const langOf = (v: unknown): Locale => (isLocale(v) ? v : "en");

/**
 * Guests may order unless the owner switched guest checkout off; a signed-in customer's order is linked to the account.
 * `replaces`: the unpaid order this basket already made, cancelled once the new one is in. Messages come back in `lang`.
 */
export async function placeOrderAction(input: Partial<CheckoutInput>, opts: { saveAddress?: boolean; offers?: boolean; lang?: Locale; replaces?: string } = {}): Promise<PlaceOrderResult> {
  const lang = langOf(opts.lang);
  // Form mistakes are answered before the limiter, so fixing a typo doesn't use up the visitor's order attempts.
  const { errors } = validateCheckout(input);
  if (Object.keys(errors).length)
    return { ok: false, message: inLang(errors.lines ?? "Please check the highlighted fields.", lang), errors: errorsInLang(errors, lang) };
  if (!(await withinLimit("order", LIMITS.order)))
    return { ok: false, message: inLang("Too many orders from this device. Please wait a while, or WhatsApp us your basket.", lang) };
  try {
    const user = await currentUser();
    if (!user && authEnabled && !(await guestCheckoutOn())) return { ok: false, message: inLang("Please sign in to place your order.", lang) };
    const r = await placeOrder(input, orderDeps(), user?.id ?? null);
    if (r.ok && user && opts.saveAddress) await saveCheckoutAddress(user.id, input).catch(() => {});
    if (r.ok && user) await rememberOnProfile(user.id, input, opts.offers).catch(() => {});
    if (r.orderId && opts.replaces)
      await replacePendingOrder(String(opts.replaces), r.orderId).catch((e) => console.error("couldn't cancel the replaced order", e));
    if (r.ok) {
      await setOrderLang(r.orderId, lang).catch(() => {});
      if (r.payment === "cod") after(() => sendOrderEmails(r.orderId)); // online orders confirm once paid (recordPayment)
    }
    return r.ok ? r : { ...r, message: inLang(r.message, lang), errors: errorsInLang(r.errors, lang) };
  } catch (e) {
    console.error("placeOrder failed", e);
    return { ok: false, message: inLang("We couldn't place the order. Please try again, or WhatsApp us your basket.", lang) };
  }
}

export type CouponCheck =
  | { ok: true; code: string; discountPaise: number; message: string }
  | { ok: false; message: string };

/** Checks a coupon against the live basket so the summary can show the saving before ordering. */
export async function checkCouponAction(code: string, lines: CartLineInput[], pincode: string, lang?: Locale): Promise<CouponCheck> {
  const r = await checkCoupon(code, lines, pincode);
  return { ...r, message: inLang(r.message, langOf(lang)) };
}

async function checkCoupon(code: string, lines: CartLineInput[], pincode: string): Promise<CouponCheck> {
  const c = String(code ?? "").trim().toUpperCase().slice(0, 30);
  if (!c) return { ok: false, message: "Enter a coupon code." };
  if (!(await withinLimit("coupon", LIMITS.coupon))) return { ok: false, message: "Too many coupon tries from this device. Please wait a few minutes." };
  // One cheap lookup first: a wrong guess never loads the catalogue.
  const coupon = await getCoupon(c);
  if (!coupon) return { ok: false, message: couponMessage("unknown") };
  const catalog = await getLiveCatalog();
  if (!catalog) return { ok: false, message: "Coupons work once online ordering is switched on." };
  const q = quote({ lines: Array.isArray(lines) ? lines.slice(0, 30) : [], pincode, couponCode: c }, { catalog, coupon, now: new Date() });
  if (!q.coupon) return { ok: false, message: "Enter a coupon code." };
  if (!q.coupon.ok) return { ok: false, message: couponMessage(q.coupon.reason, q.coupon.minOrderPaise) };
  return { ok: true, code: q.coupon.code, discountPaise: q.coupon.discountPaise, message: q.coupon.description || "Coupon applied." };
}

export type ConfirmResult = { ok: boolean; status: "placed" | "pending" | "failed"; message?: string };

/** Razorpay checkout handler → verify the signature, then record what Razorpay says about the payment. */
export async function confirmPaymentAction(p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }, lang?: Locale): Promise<ConfirmResult> {
  const r = await confirmPayment(p);
  return r.message ? { ...r, message: inLang(r.message, langOf(lang)) } : r;
}

async function confirmPayment(p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }): Promise<ConfirmResult> {
  if (!razorpayConfig()) return { ok: false, status: "failed", message: "Online payment isn't set up." };
  if (!verifyPaymentSignature(p.razorpay_order_id, p.razorpay_payment_id, p.razorpay_signature))
    return { ok: false, status: "failed", message: "We couldn't verify this payment. If money was taken, WhatsApp us and we'll sort it out." };
  try {
    const pay = await fetchPayment(p.razorpay_payment_id);
    if (pay.order_id !== p.razorpay_order_id) return { ok: false, status: "failed", message: "Payment and order don't match." };
    const r = await recordPayment({ razorpayOrderId: pay.order_id, paymentId: pay.id, amount: pay.amount, status: pay.status, method: pay.method, raw: pay });
    // duplicate_payment: the order is paid; the extra payment is refunded by the team (recordPayment alerts them).
    if (["placed", "already_placed", "paid_needs_attention", "duplicate_payment"].includes(r.outcome)) return { ok: true, status: "placed" };
    if (r.outcome === "noted") return { ok: true, status: "pending" }; // authorised, waiting for capture (webhook finishes it)
    // Money was taken but can't go to this order: say so, never "didn't go through".
    if (r.outcome === "paid_after_cancel")
      return { ok: false, status: "failed", message: "We received your payment, but this order had already been cancelled. We'll refund it in full; WhatsApp us if you have questions." };
    if (r.outcome === "amount_mismatch")
      return { ok: false, status: "failed", message: "The amount paid didn't match the order, so the order wasn't placed. We'll refund the payment in full; WhatsApp us if you have questions." };
    return { ok: false, status: "failed", message: "The payment didn't go through. You can try again or choose cash on delivery." };
  } catch (e) {
    console.error("confirmPayment failed", e);
    // The signed webhook will still record it; show the order as being confirmed.
    return { ok: true, status: "pending" };
  }
}

export type CheckoutProfile = {
  name: string;
  phone: string;
  email: string | null;
  address: { name: string; phone: string; address: string; landmark: string | null; pincode: string } | null;
  hasAddresses: boolean;
  offers: boolean;
};

/** Prefill for a signed-in shopper: their default address, name and verified mobile. Null for guests. */
export async function checkoutProfileAction(): Promise<CheckoutProfile | null> {
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return null;
  const [profile, addr] = await Promise.all([
    db.from("profiles").select("full_name, phone, marketing_opt_in").eq("id", user.id).maybeSingle(),
    db.from("addresses").select("name, phone, address, landmark, pincode, is_default").order("is_default", { ascending: false }).limit(1),
  ]);
  const a = addr.data?.[0] ?? null;
  return {
    name: profile.data?.full_name ?? user.name ?? "",
    phone: profile.data?.phone ?? user.phone ?? "",
    email: user.email,
    address: a ? { name: a.name, phone: a.phone, address: a.address, landmark: a.landmark, pincode: a.pincode } : null,
    hasAddresses: Boolean(a),
    offers: Boolean(profile.data?.marketing_opt_in),
  };
}

async function saveCheckoutAddress(userId: string, input: Partial<CheckoutInput>) {
  const db = await authClient();
  const phone = normalisePhone(String(input.phone ?? ""));
  if (!db || !phone) return;
  const { count } = await db.from("addresses").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= 5) return;
  await db.from("addresses").insert({
    user_id: userId,
    label: count ? "Address " + (count + 1) : "Home",
    name: String(input.name ?? "").trim().slice(0, 80),
    phone,
    address: String(input.address ?? "").trim().slice(0, 300),
    landmark: String(input.landmark ?? "").trim().slice(0, 120) || null,
    pincode: String(input.pincode ?? ""),
    is_default: !count,
  });
}

/** The mobile number on the account (if it had none) and the offer-email choice, from a placed order. */
async function rememberOnProfile(userId: string, input: Partial<CheckoutInput>, offers?: boolean) {
  const phone = normalisePhone(String(input.phone ?? ""));
  const svc = serviceClient();
  if (svc && phone) await svc.from("profiles").update({ phone }).eq("id", userId).is("phone", null);
  if (offers) await (await authClient())?.rpc("set_marketing_opt_in", { p_on: true });
}

/** Admin → Team & settings → "Let shoppers order without an account". On unless switched off. */
async function guestCheckoutOn() {
  return (await getCatalog()).settings.guestCheckout !== false;
}
