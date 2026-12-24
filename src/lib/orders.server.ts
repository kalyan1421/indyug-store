import "server-only";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { CATALOG_TAG, getCoupon, getLiveCatalog } from "./catalog";
import { payState, type PayState } from "./order-status";
import type { OrderDeps } from "./orders";
import type { PendingDeps, PendingOrder } from "./pending-order";
import { createRazorpayOrder, fetchOrderPayments, razorpayConfig, toPaymentStatus } from "./razorpay";
import { serviceClient } from "./supabase/server";
import type { Locale } from "./i18n";

/** Real dependencies for placeOrder: Supabase (service role) and Razorpay. */
export function orderDeps(): OrderDeps {
  return {
    loadCatalog: getLiveCatalog,
    getCoupon,
    async createOrder(payload) {
      const db = serviceClient();
      if (!db) throw new Error("store_not_connected");
      const { data, error } = await db.rpc("create_order", { p: payload });
      if (error) throw error;
      const row = (data as { id: string; number: string }[])[0];
      if (payload.payment_method === "cod") revalidateTag(CATALOG_TAG, "max"); // stock moved
      return row;
    },
    async attachRazorpayOrder(orderId, razorpayOrderId) {
      const { error } = await serviceClient()!.rpc("attach_razorpay_order", { p_order: orderId, p_rzp_order: razorpayOrderId });
      if (error) throw error;
    },
    createRazorpayOrder: (input) => createRazorpayOrder(input),
    razorpayKeyId: razorpayConfig()?.keyId ?? null,
    now: new Date(),
  };
}

/** Real dependencies for resumePayment and switchToCod. The admin passes its own `switchToCod`, so the history shows who did it. */
export function pendingDeps(over: Partial<PendingDeps> = {}): PendingDeps {
  const { createRazorpayOrder: create, attachRazorpayOrder, razorpayKeyId, loadCatalog } = orderDeps();
  return {
    load: loadPendingOrder,
    loadCatalog,
    razorpayPayments: (id) => fetchOrderPayments(id),
    recordPayment,
    createRazorpayOrder: create,
    attachRazorpayOrder,
    async switchToCod(id) {
      const db = serviceClient();
      if (!db) throw new Error("store_not_connected");
      const { error } = await db.rpc("switch_order_to_cod", { p_order: id });
      if (error) throw error;
      revalidateTag(CATALOG_TAG, "max"); // stock moved
    },
    razorpayKeyId,
    ...over,
  };
}

async function loadPendingOrder(id: string): Promise<PendingOrder | null> {
  const db = serviceClient();
  if (!db || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await db
    .from("orders")
    .select(
      "id, number, status, total_paise, name, phone, email, pincode, razorpay_order_id, order_items(product_name, size, qty, unit_paise, variants(price_paise, stock, active, products(active)))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  type Pack = { price_paise: number; stock: number | null; active: boolean; products: { active: boolean } | null };
  return {
    id: data.id,
    number: data.number,
    status: data.status,
    totalPaise: data.total_paise,
    name: data.name,
    phone: data.phone,
    email: data.email,
    pincode: data.pincode,
    razorpayOrderId: data.razorpay_order_id,
    items: data.order_items.map((i) => {
      const v = i.variants as unknown as Pack | null; // to-one: a single row, whatever the untyped client infers
      return {
        name: i.product_name,
        size: i.size,
        qty: i.qty,
        unitPaise: i.unit_paise,
        now: v?.active && v.products?.active ? { pricePaise: v.price_paise, stock: v.stock } : null,
      };
    }),
  };
}

/** A new order from the same basket cancels the unpaid one it replaces. An order with a payment on it is left alone. */
export async function replacePendingOrder(oldId: string, newId: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(oldId)) return;
  const { error } = await serviceClient()!.rpc("replace_pending_order", { p_old: oldId, p_new: newId });
  if (error) throw error;
}

export type PaymentOutcome =
  | "placed"
  | "already_placed"
  | "failed"
  | "noted"
  | "amount_mismatch"
  | "paid_needs_attention"
  | "paid_after_cancel" // money taken for a cancelled order: refund
  | "duplicate_payment" // a second payment on an order already paid: refund it
  | "unknown_order";

const REFUND_OUTCOMES = new Set<PaymentOutcome>(["paid_after_cancel", "duplicate_payment", "amount_mismatch"]);

/** Idempotent: the webhook and the checkout callback may both report the same payment. */
export async function recordPayment(p: { razorpayOrderId: string; paymentId: string; amount: number; status: string; method?: string; raw: unknown }) {
  const db = serviceClient();
  if (!db) throw new Error("store_not_connected");
  const { data, error } = await db.rpc("record_payment", {
    p_rzp_order: p.razorpayOrderId,
    p_payment_id: p.paymentId,
    p_amount: p.amount,
    p_status: toPaymentStatus(p.status),
    p_method: p.method ?? null,
    p_raw: p.raw ?? {},
  });
  if (error) throw error;
  const row = (data as { order_id: string | null; outcome: PaymentOutcome }[])[0];
  if (row.outcome === "placed" || row.outcome === "paid_needs_attention") revalidateTag(CATALOG_TAG, "max");
  // Paid: confirm by email after the response (sendOrderEmails sends once, whichever caller gets here first).
  if (row.order_id && (row.outcome === "placed" || row.outcome === "already_placed")) {
    const id = row.order_id;
    after(async () => (await import("./email.server")).sendOrderEmails(id));
  }
  // Money that has to go back: tell the team (record_payment already logged a "REFUND:" order event).
  if (row.order_id && REFUND_OUTCOMES.has(row.outcome) && p.status === "captured") {
    const id = row.order_id;
    const reason = row.outcome as "paid_after_cancel" | "duplicate_payment" | "amount_mismatch";
    after(async () => (await import("./email.server")).sendRefundAlert(id, { id: p.paymentId, amountPaise: p.amount }, reason));
  }
  return row;
}

/** The checkout language, so the confirmation email can be sent in it later (online orders confirm on payment). */
export async function setOrderLang(orderId: string, lang: Locale) {
  if (lang === "en") return; // the column default
  await serviceClient()?.from("orders").update({ lang }).eq("id", orderId);
}

export type OrderView = {
  id: string;
  number: string;
  status: string;
  paymentMethod: "cod" | "razorpay";
  /** Whether the money has arrived. An online order is not paid just because online was chosen. */
  pay: PayState;
  placedAt: string;
  name: string;
  phone: string;
  address: string;
  landmark: string | null;
  pincode: string;
  slot: string | null;
  subtotalPaise: number;
  bundleDiscountPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
  items: { productName: string; size: string; qty: number; unitPaise: number; bundleDiscountPaise: number; batchCode: string | null }[];
};

/** The order page reads by id. Ids are random UUIDs, so only the person holding the link can see it. */
export async function getOrderView(id: string): Promise<OrderView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = serviceClient();
  if (!db) return null;
  const { data, error } = await db
    .from("orders")
    .select(
      "id, number, status, payment_method, placed_at, name, phone, address, landmark, pincode, slot, subtotal_paise, bundle_discount_paise, coupon_code, coupon_discount_paise, delivery_fee_paise, total_paise, order_items(product_name, size, qty, unit_paise, bundle_discount_paise, batch_code), payments(status)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    number: data.number,
    status: data.status,
    paymentMethod: data.payment_method,
    pay: payState(data.payment_method, data.status, data.payments.map((p) => p.status)),
    placedAt: data.placed_at,
    name: data.name,
    phone: data.phone,
    address: data.address,
    landmark: data.landmark,
    pincode: data.pincode,
    slot: data.slot,
    subtotalPaise: data.subtotal_paise,
    bundleDiscountPaise: data.bundle_discount_paise,
    couponCode: data.coupon_code,
    couponDiscountPaise: data.coupon_discount_paise,
    deliveryFeePaise: data.delivery_fee_paise,
    totalPaise: data.total_paise,
    items: data.order_items.map((i) => ({
      productName: i.product_name,
      size: i.size,
      qty: i.qty,
      unitPaise: i.unit_paise,
      bundleDiscountPaise: i.bundle_discount_paise,
      batchCode: i.batch_code,
    })),
  };
}
