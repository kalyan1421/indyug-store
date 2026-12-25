export type OrderStatus = "pending_payment" | "placed" | "confirmed" | "packed" | "out_for_delivery" | "delivered" | "cancelled" | "returned";
export type Tone = "ok" | "warn" | "crit" | "teal" | "neutral";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone; next: OrderStatus[] }> = {
  pending_payment: { label: "Waiting for payment", tone: "warn", next: ["cancelled"] },
  placed: { label: "New", tone: "warn", next: ["confirmed", "cancelled"] },
  confirmed: { label: "Confirmed", tone: "ok", next: ["packed", "cancelled"] },
  packed: { label: "Packed", tone: "teal", next: ["out_for_delivery", "cancelled"] },
  out_for_delivery: { label: "Out for delivery", tone: "teal", next: ["delivered", "returned"] },
  delivered: { label: "Delivered", tone: "ok", next: ["returned"] },
  cancelled: { label: "Cancelled", tone: "crit", next: [] },
  returned: { label: "Returned", tone: "neutral", next: [] },
}; // mirrors public.allowed_next_status in supabase/migrations/20261031000000_admin.sql

/**
 * What has happened with the money. The payment method alone doesn't say: an online order may never have been paid.
 * `payments` are the statuses recorded for the order (public.payments).
 */
export type PayState = "cod" | "paid" | "confirming" | "unpaid";

export function payState(method: string, status: string, payments: string[]): PayState {
  if (method === "cod") return "cod";
  if (status === "pending_payment") return payments.some((p) => p === "authorized" || p === "captured") ? "confirming" : "unpaid";
  if (payments.includes("captured")) return "paid";
  if (status === "cancelled") return "unpaid";
  return "paid"; // only record_payment moves an online order past pending_payment
}

/** The same, in the admin's words. */
export const PAY_LABEL: Record<PayState, string> = {
  cod: "Cash on delivery",
  paid: "Paid online",
  confirming: "Online payment being confirmed",
  unpaid: "Online, not paid",
};

export const statusInfo = (s: string) => ORDER_STATUS[s as OrderStatus] ?? { label: s, tone: "neutral" as Tone, next: [] };
