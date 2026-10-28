import type { NextRequest } from "next/server";
import { getStaff } from "@/lib/admin";
import { toCsv } from "@/lib/csv";
import { istRange } from "@/lib/reports";

// Orders export for accounts/GST. Team only; cells are formula-safe (see lib/csv.ts).
export async function GET(request: NextRequest) {
  const s = await getStaff();
  if (!s?.role || s.role === "delivery") return new Response("Not allowed", { status: 403 });
  const p = request.nextUrl.searchParams;
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const from = ISO.test(p.get("from") ?? "") ? p.get("from")! : "2026-01-01";
  const to = ISO.test(p.get("to") ?? "") ? p.get("to")! : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const { fromIso, toIso } = istRange(from, to);

  const { data, error } = await s.db
    .from("orders")
    .select("number, placed_at, status, payment_method, name, phone, pincode, subtotal_paise, bundle_discount_paise, coupon_code, coupon_discount_paise, delivery_fee_paise, total_paise, order_items(product_name, size, qty, unit_paise, batch_code)")
    .gte("placed_at", fromIso)
    .lte("placed_at", toIso)
    .order("placed_at")
    .limit(10000);
  if (error) return new Response("Couldn't export", { status: 500 });

  const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const rs = (p: number) => (p / 100).toFixed(2);
  const rows: unknown[][] = [
    ["Order", "Placed (IST)", "Status", "Payment", "Customer", "Mobile", "Pincode", "Items", "Batches", "Subtotal", "Bundle savings", "Coupon", "Coupon discount", "Delivery", "Total"],
  ];
  for (const o of data ?? []) {
    rows.push([
      o.number,
      when.format(new Date(o.placed_at)),
      o.status,
      o.payment_method === "cod" ? "COD" : "Online",
      o.name,
      o.phone,
      o.pincode,
      o.order_items.map((i) => `${i.product_name} ${i.size} x${i.qty} @${rs(i.unit_paise)}`).join("; "),
      [...new Set(o.order_items.map((i) => i.batch_code).filter(Boolean))].join("; "),
      rs(o.subtotal_paise),
      rs(o.bundle_discount_paise),
      o.coupon_code ?? "",
      rs(o.coupon_discount_paise),
      rs(o.delivery_fee_paise),
      rs(o.total_paise),
    ]);
  }
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="indyug-orders-${from}-to-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
