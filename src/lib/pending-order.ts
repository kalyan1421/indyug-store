// An online order whose payment was not finished: pay it later, or switch it to cash on delivery.
// Before doing either we ask Razorpay what it knows about the order, so a payment that went through while the
// customer's phone lost signal is recorded instead of being asked for twice.
// Dependencies are passed in so this runs in unit tests without Supabase or Razorpay.

import { dbErrorMessage } from "./orders";
import { PACK_SIZES } from "./sizes";
import type { Catalog, PackSize } from "./types";

export type PendingItem = {
  name: string;
  size: string;
  qty: number;
  unitPaise: number;
  /** The pack as it is on sale now. Null = no longer sold. */
  now: { pricePaise: number; stock: number | null } | null;
};

export type PendingOrder = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  name: string;
  phone: string;
  email: string | null;
  pincode: string;
  razorpayOrderId: string | null;
  items: PendingItem[];
};

export type RazorpayWindow = { keyId: string; orderId: string; amount: number; name: string; contact: string; email?: string };

export type PendingResult =
  | { ok: true; state: "placed" | "paid" | "confirming" } // nothing to ask the customer for: read the order again
  | { ok: true; state: "pay"; razorpay: RazorpayWindow }
  | { ok: false; message: string };

type Payment = { id: string; order_id: string; amount: number; status: string; method?: string };

const CLOSED = ["cancelled", "returned"];

export type PendingDeps = {
  load: (id: string) => Promise<PendingOrder | null>;
  loadCatalog: () => Promise<Catalog | null>;
  razorpayPayments: (razorpayOrderId: string) => Promise<Payment[]>;
  recordPayment: (p: { razorpayOrderId: string; paymentId: string; amount: number; status: string; method?: string; raw: unknown }) => Promise<{ outcome: string }>;
  createRazorpayOrder: (input: { amountPaise: number; receipt: string; notes: Record<string, string> }) => Promise<{ id: string }>;
  attachRazorpayOrder: (orderId: string, razorpayOrderId: string) => Promise<void>;
  switchToCod: (orderId: string) => Promise<void>;
  razorpayKeyId: string | null;
};

const NOT_FOUND = "We couldn't find that order.";
const NOT_WAITING = "This order isn't waiting for payment any more. Refresh the page to see where it is.";
const CONFIRMING = "A payment for this order is still being confirmed. Please wait a few minutes, then refresh this page.";

/** Why an unpaid order can't go ahead as it was made: a pack sold out, went off sale or changed price since. */
export function pendingProblem(items: PendingItem[], opts: { anyPrice?: boolean } = {}): string | null {
  for (const i of items) {
    const what = `${i.name} ${PACK_SIZES[i.size as PackSize]?.label ?? i.size}`;
    if (!i.now) return `${what} is no longer available, so this order can't go ahead. Please place a new order.`;
    if (i.now.stock !== null && i.now.stock < i.qty) return `${what} has sold out, so this order can't go ahead. Please place a new order.`;
    if (!opts.anyPrice && i.now.pricePaise !== i.unitPaise) return `The price of ${what} has changed since this order. Please place a new order.`;
  }
  return null;
}

/** What Razorpay says about the order. A captured or refunded payment is recorded on the way. */
async function askRazorpay(o: PendingOrder, deps: PendingDeps): Promise<"open" | "paid" | "confirming"> {
  if (!o.razorpayOrderId) return "open";
  let payments: Payment[];
  try {
    payments = await deps.razorpayPayments(o.razorpayOrderId);
  } catch (e) {
    // Can't reach Razorpay: carry on. It refuses a second payment on a paid order, and record_payment handles a
    // payment that arrives after a switch to cash on delivery.
    console.error("razorpay order lookup failed", e);
    return "open";
  }
  const record = (p: Payment) =>
    deps.recordPayment({ razorpayOrderId: o.razorpayOrderId!, paymentId: p.id, amount: p.amount, status: p.status, method: p.method, raw: p });
  const paid = payments.find((p) => p.status === "captured");
  if (paid) return (await record(paid)).outcome === "amount_mismatch" ? "confirming" : "paid"; // a mismatch alerts the team
  // A payment that was only authorised goes back to the customer by itself; note it so it stops holding the order up.
  for (const p of payments) if (p.status === "refunded") await record(p);
  return payments.some((p) => p.status === "authorized") ? "confirming" : "open";
}

/** Opens the payment again for an order that was saved but not paid. */
export async function resumePayment(id: string, deps: PendingDeps): Promise<PendingResult> {
  const o = await deps.load(id);
  if (!o) return { ok: false, message: NOT_FOUND };
  if (CLOSED.includes(o.status)) return { ok: false, message: NOT_WAITING };
  if (o.status !== "pending_payment") return { ok: true, state: "placed" };
  const state = await askRazorpay(o, deps);
  if (state !== "open") return { ok: true, state };
  if (!deps.razorpayKeyId) return { ok: false, message: "Online payment isn't available yet. Choose cash on delivery." };
  const problem = pendingProblem(o.items);
  if (problem) return { ok: false, message: problem };

  let razorpayOrderId = o.razorpayOrderId;
  if (!razorpayOrderId) {
    // The first try couldn't reach Razorpay, so the order has none yet.
    razorpayOrderId = (await deps.createRazorpayOrder({ amountPaise: o.totalPaise, receipt: o.number, notes: { order_id: o.id, order_number: o.number } })).id;
    await deps.attachRazorpayOrder(o.id, razorpayOrderId);
  }
  return {
    ok: true,
    state: "pay",
    razorpay: { keyId: deps.razorpayKeyId, orderId: razorpayOrderId, amount: o.totalPaise, name: o.name, contact: o.phone, email: o.email ?? undefined },
  };
}

/** Why this order can't be paid in cash at the door, or null when it can. */
export function codProblem(o: { pincode: string; totalPaise: number }, catalog: Pick<Catalog, "zones" | "settings">): string | null {
  if (!catalog.zones.find((z) => z.pincode === o.pincode)?.codOk) return "Cash on delivery isn't available for this pincode. Please pay online.";
  if (o.totalPaise > catalog.settings.codLimitPaise)
    return `Cash on delivery is available up to ₹${Math.round(catalog.settings.codLimitPaise / 100)}. Please pay online for this order.`;
  return null;
}

/**
 * Turns an unpaid online order into a cash-on-delivery order.
 * `team`: staff who have spoken to the customer may go over the pincode and amount limits and keep the older price.
 */
export async function switchToCod(id: string, deps: PendingDeps, opts: { team?: boolean } = {}): Promise<PendingResult> {
  const o = await deps.load(id);
  if (!o) return { ok: false, message: NOT_FOUND };
  if (CLOSED.includes(o.status)) return { ok: false, message: NOT_WAITING };
  if (o.status !== "pending_payment") return { ok: true, state: "placed" };
  const state = await askRazorpay(o, deps);
  if (state === "paid") return { ok: true, state };
  if (state === "confirming") return { ok: false, message: CONFIRMING };
  if (!opts.team) {
    const catalog = await deps.loadCatalog();
    if (!catalog) return { ok: false, message: "We couldn't reach the shop. Check your connection and try again." };
    const problem = codProblem(o, catalog);
    if (problem) return { ok: false, message: problem };
  }
  const problem = pendingProblem(o.items, { anyPrice: opts.team });
  if (problem) return { ok: false, message: problem };
  try {
    await deps.switchToCod(o.id);
  } catch (e) {
    return { ok: false, message: switchErrorMessage(e) };
  }
  return { ok: true, state: "placed" };
}

/** Map an exception from switch_order_to_cod to something a person can act on. */
export function switchErrorMessage(err: unknown): string {
  const m = String((err as { message?: string })?.message ?? err);
  if (m.includes("order_not_waiting")) return NOT_WAITING;
  if (m.includes("payment_in_progress")) return CONFIRMING;
  if (m.includes("out_of_stock")) return `${m.split("out_of_stock: ")[1] ?? "An item"} has sold out, so this order can't go ahead. Please place a new order.`;
  if (m.includes("coupon_used_up")) return "The coupon on this order has been fully used. Please place a new order.";
  if (/not allowed/.test(m)) return "Your role can't do that. Ask the owner.";
  return dbErrorMessage(err);
}
