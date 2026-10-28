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

export const statusInfo = (s: string) => ORDER_STATUS[s as OrderStatus] ?? { label: s, tone: "neutral" as Tone, next: [] };
