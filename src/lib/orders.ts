// Checkout on the server: validate the form, price the basket from live rows, create the order
// atomically in Postgres, and (for online payment) create the matching Razorpay order.
// Dependencies are passed in so this runs in unit tests without Supabase or Razorpay.

import { validPin } from "./geo";
import { isOrderable, MAX_QTY, quote, type CartLineInput, type Quote } from "./pricing";
import { PACK_SIZES } from "./sizes";
import type { Catalog, Coupon, PackSize } from "./types";

export const SLOTS = ["Morning 9–12", "Afternoon 12–4", "Evening 4–8"] as const;
export type PaymentChoice = "cod" | "online";

export type CheckoutInput = {
  lines: CartLineInput[];
  name: string;
  phone: string;
  email?: string;
  address: string;
  landmark?: string;
  pincode: string;
  slot: string;
  notes?: string;
  couponCode?: string;
  payment: PaymentChoice;
  /** From "Use my current location": helps the delivery person find the door. Optional. */
  lat?: number;
  lng?: number;
};

export type FieldErrors = Partial<Record<"name" | "phone" | "email" | "address" | "pincode" | "slot" | "payment" | "lines", string>>;

export type PlaceOrderResult =
  | { ok: false; message: string; errors?: FieldErrors; orderId?: string } // orderId: saved, but online payment couldn't start
  | { ok: true; orderId: string; number: string; payment: "cod" }
  | {
      ok: true;
      orderId: string;
      number: string;
      payment: "online";
      razorpay: { keyId: string; orderId: string; amount: number; name: string; contact: string; email?: string };
    };

export type OrderDeps = {
  loadCatalog: () => Promise<Catalog | null>;
  getCoupon: (code: string) => Promise<Coupon | null>;
  createOrder: (payload: OrderPayload) => Promise<{ id: string; number: string }>;
  attachRazorpayOrder: (orderId: string, razorpayOrderId: string) => Promise<void>;
  createRazorpayOrder: (input: { amountPaise: number; receipt: string; notes: Record<string, string> }) => Promise<{ id: string }>;
  razorpayKeyId: string | null;
  now: Date;
};

export type OrderPayload = {
  customer_id: string | null;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  landmark: string | null;
  pincode: string;
  slot: string;
  notes: string | null;
  subtotal_paise: number;
  bundle_discount_paise: number;
  coupon_code: string | null;
  coupon_discount_paise: number;
  delivery_fee_paise: number;
  total_paise: number;
  payment_method: "cod" | "razorpay";
  delivery_lat: number | null;
  delivery_lng: number | null;
  items: { slug: string; size: PackSize; qty: number; unit_paise: number; bundle_discount_paise: number }[];
};

const clean = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);

/** 98765 43210, 09876543210, +91 98765-43210 → +919876543210. Indian mobiles start 6–9. */
export function normalisePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

export function validateCheckout(raw: Partial<CheckoutInput>): { input?: CheckoutInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = clean(raw.name, 80);
  const phone = normalisePhone(String(raw.phone ?? ""));
  const email = clean(raw.email, 120);
  const address = clean(raw.address, 300);
  const pincode = clean(raw.pincode, 6);
  const slot = clean(raw.slot, 40);

  if (name.length < 2) errors.name = "Please enter your name.";
  if (!phone) errors.phone = "Enter a 10-digit Indian mobile number.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "That email doesn't look right.";
  if (address.length < 8) errors.address = "Please add house number, street and area.";
  if (!/^\d{6}$/.test(pincode)) errors.pincode = "Enter a 6-digit pincode.";
  if (!SLOTS.includes(slot as (typeof SLOTS)[number])) errors.slot = "Pick a delivery slot.";
  if (raw.payment !== "cod" && raw.payment !== "online") errors.payment = "Choose how you'd like to pay.";

  const lines = Array.isArray(raw.lines)
    ? raw.lines
        .filter((l) => l && typeof l.slug === "string" && l.size in PACK_SIZES)
        .map((l) => ({ slug: clean(l.slug, 60), size: l.size as PackSize, qty: Number(l.qty) }))
        .slice(0, 30)
    : [];
  if (!lines.length) errors.lines = "Your basket is empty.";
  if (lines.some((l) => !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY)) errors.lines = "Check the quantities in your basket.";

  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    input: {
      lines,
      name,
      phone: phone!,
      email: email || undefined,
      address,
      landmark: clean(raw.landmark, 120) || undefined,
      pincode,
      slot,
      notes: clean(raw.notes, 300) || undefined,
      couponCode: clean(raw.couponCode, 30).toUpperCase() || undefined,
      payment: raw.payment as PaymentChoice,
      ...(validPin(raw.lat, raw.lng) ?? {}), // a bad or missing pin is simply left out
    },
  };
}

/** Plain-language reason for a quote that can't be ordered. */
export function quoteProblem(q: Quote, catalog: Catalog): string | null {
  const p = q.problems[0];
  if (p) {
    const name = catalog.products.find((x) => x.slug === p.slug)?.name ?? "An item";
    const size = PACK_SIZES[p.size]?.label ?? p.size;
    if (p.reason === "out_of_stock") return `${name} ${size} just sold out. Please remove it from your basket.`;
    if (p.reason === "short_stock") return `Only ${p.available} of ${name} ${size} left. Please lower the quantity.`;
    return `${name} ${size} is no longer available. Please remove it from your basket.`;
  }
  if (q.zoneProblem === "not_served") return "We don't deliver to this pincode yet. WhatsApp us and we'll try to help.";
  if (q.zoneProblem === "missing_pincode") return "Enter your pincode.";
  if (q.coupon && !q.coupon.ok) return couponMessage(q.coupon.reason, q.coupon.minOrderPaise);
  if (!q.lines.length) return "Your basket is empty.";
  return null;
}

export function couponMessage(reason: string, minOrderPaise?: number): string {
  switch (reason) {
    case "below_minimum":
      return `This coupon needs an order of at least ₹${Math.round((minOrderPaise ?? 0) / 100)} (after bundle savings).`;
    case "expired":
      return "This coupon has expired.";
    case "not_started":
      return "This coupon isn't active yet.";
    case "used_up":
      return "This coupon has been fully used.";
    case "no_eligible_items":
      return "This coupon only applies to 5 L and 15 L packs.";
    default:
      return "We don't recognise that coupon code.";
  }
}

/** Map a Postgres exception from create_order to something a shopper can act on. */
export function dbErrorMessage(err: unknown): string {
  const m = String((err as { message?: string })?.message ?? err);
  if (m.includes("price_changed")) return "A price changed while you were checking out. Please check your basket and try again.";
  if (m.includes("out_of_stock")) return `${m.split("out_of_stock: ")[1] ?? "An item"} just sold out. Please update your basket.`;
  if (m.includes("coupon_used_up")) return "That coupon has just been fully used. Remove it to place the order.";
  if (m.includes("coupon_first_order_only")) return "This coupon is for first orders only. Remove it to place the order.";
  return "We couldn't place the order. Please try again, or WhatsApp us your basket.";
}

export async function placeOrder(raw: Partial<CheckoutInput>, deps: OrderDeps, customerId: string | null = null): Promise<PlaceOrderResult> {
  const { input, errors } = validateCheckout(raw);
  if (!input) return { ok: false, message: errors.lines ?? "Please check the highlighted fields.", errors };

  const catalog = await deps.loadCatalog();
  if (!catalog) return { ok: false, message: "Online ordering isn't switched on yet. Please send your basket on WhatsApp." };
  if (input.payment === "online" && !deps.razorpayKeyId)
    return { ok: false, message: "Online payment isn't available yet. Choose cash on delivery.", errors: { payment: "Online payment isn't available yet." } };

  const coupon = input.couponCode ? await deps.getCoupon(input.couponCode) : null;
  const q = quote({ lines: input.lines, pincode: input.pincode, couponCode: input.couponCode }, { catalog, coupon, now: deps.now });
  if (!isOrderable(q)) {
    const message = quoteProblem(q, catalog) ?? "Please check your basket.";
    return { ok: false, message, errors: q.zoneProblem ? { pincode: message } : undefined };
  }
  if (input.payment === "cod" && !q.codAllowed) {
    const message = q.zone?.codOk === false ? "Cash on delivery isn't available for this pincode. Please pay online." : `Cash on delivery is available up to ₹${Math.round(catalog.settings.codLimitPaise / 100)}. Please pay online for this order.`;
    return { ok: false, message, errors: { payment: message } };
  }

  const payload: OrderPayload = {
    customer_id: customerId,
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    address: input.address,
    landmark: input.landmark ?? null,
    pincode: input.pincode,
    slot: input.slot,
    notes: input.notes ?? null,
    subtotal_paise: q.subtotalPaise,
    bundle_discount_paise: q.bundleDiscountPaise,
    coupon_code: q.coupon?.ok ? q.coupon.code : null,
    coupon_discount_paise: q.couponDiscountPaise,
    delivery_fee_paise: q.deliveryFeePaise,
    total_paise: q.totalPaise,
    payment_method: input.payment === "cod" ? "cod" : "razorpay",
    delivery_lat: input.lat ?? null,
    delivery_lng: input.lng ?? null,
    items: q.lines.map((l) => ({ slug: l.slug, size: l.size, qty: l.qty, unit_paise: l.unitPaise, bundle_discount_paise: l.bundleDiscountPaise })),
  };

  let order: { id: string; number: string };
  try {
    order = await deps.createOrder(payload);
  } catch (e) {
    return { ok: false, message: dbErrorMessage(e) };
  }
  if (input.payment === "cod") return { ok: true, orderId: order.id, number: order.number, payment: "cod" };

  try {
    const rzp = await deps.createRazorpayOrder({ amountPaise: q.totalPaise, receipt: order.number, notes: { order_id: order.id, order_number: order.number } });
    await deps.attachRazorpayOrder(order.id, rzp.id);
    return {
      ok: true,
      orderId: order.id,
      number: order.number,
      payment: "online",
      razorpay: { keyId: deps.razorpayKeyId!, orderId: rzp.id, amount: q.totalPaise, name: input.name, contact: input.phone, email: input.email },
    };
  } catch {
    return { ok: false, orderId: order.id, message: `Order ${order.number} is saved but online payment couldn't start. Please try again or choose cash on delivery.` };
  }
}
