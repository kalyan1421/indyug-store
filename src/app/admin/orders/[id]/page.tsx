import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { PrintButton } from "@/components/admin/PrintButton";
import { Badge } from "@/components/ui/Badge";
import { requireTeam } from "@/lib/admin";
import { waLink } from "@/lib/format";
import { directionsUrl } from "@/lib/geo";
import { PAY_LABEL, payState, statusInfo } from "@/lib/order-status";
import { fetchOrderPayments } from "@/lib/razorpay";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { assignOrder, setOrderStatus, switchOrderToCod } from "../../actions";

export const metadata = { title: "Order" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const time = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const ACTION_LABEL: Record<string, string> = {
  confirmed: "Confirm order",
  packed: "Mark packed",
  out_for_delivery: "Send out for delivery",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
  returned: "Mark returned",
};

/** What is still to go back to the customer, going by Razorpay. If it can't be reached, assume all of it. */
async function refundState(razorpayOrderId: string | null, captured: { razorpay_payment_id: string; amount_paise: number }[]) {
  const ids = new Set(captured.map((p) => p.razorpay_payment_id));
  const total = captured.reduce((sum, p) => sum + p.amount_paise, 0);
  if (!razorpayOrderId) return { duePaise: total, checked: false };
  try {
    const live = (await fetchOrderPayments(razorpayOrderId)).filter((p) => ids.has(p.id));
    if (live.length < ids.size) return { duePaise: total, checked: false };
    return { duePaise: live.reduce((sum, p) => sum + p.amount - (p.amount_refunded ?? 0), 0), checked: true };
  } catch (e) {
    console.error("refund check failed", e);
    return { duePaise: total, checked: false };
  }
}

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const { db } = await requireTeam();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: o }, { data: events }, { data: payments }, { data: team }] = await Promise.all([
    db.from("orders").select("*, order_items(product_name, size, qty, unit_paise, bundle_discount_paise, batch_code)").eq("id", id).maybeSingle(),
    db.from("order_events").select("at, from_status, to_status, note, by").eq("order_id", id).order("at"),
    db.from("payments").select("razorpay_payment_id, amount_paise, status, method, created_at").eq("order_id", id).order("created_at"),
    db.rpc("admin_team"),
  ]);
  if (!o) notFound();
  const s = statusInfo(o.status);
  const pay = payState(o.payment_method, o.status, (payments ?? []).map((p) => p.status));
  const captured = (payments ?? []).filter((p) => p.status === "captured");
  const paidPaise = captured.reduce((sum, p) => sum + p.amount_paise, 0);
  // Money taken for an order that isn't going ahead. Razorpay knows whether it has gone back; we only keep the payment.
  const closed = o.status === "cancelled" || o.status === "returned";
  const refund = closed && captured.length ? await refundState(o.razorpay_order_id, captured) : null;
  const people = (team ?? []) as { id: string; name: string | null; phone: string | null; role: string }[];
  const who = (uid: string | null) => people.find((p) => p.id === uid)?.name ?? (uid ? "Team" : "System");
  const firstName = o.name.split(" ")[0];
  const wa = waLink(o.phone.replace("+", ""), `Namaste ${firstName}, this is INDYUG about your order ${o.number}. `);

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">
            <Link href="/admin/orders">Orders</Link> / {o.number}
          </p>
          <h1>
            {o.number} · {o.name}
          </h1>
          <p className="adm-row" style={{ marginTop: 8 }}>
            <Badge tone={s.tone}>{s.label}</Badge>
            <span className="adm-muted">
              {time.format(new Date(o.placed_at))} · {PAY_LABEL[pay]}
            </span>
          </p>
        </div>
        <div className="adm-row adm-noprint">
          <a className="btn btn-wa adm-btn" href={wa} target="_blank" rel="noopener">
            WhatsApp {firstName}
          </a>
          <a className="btn btn-ghost adm-btn" href={`tel:${o.phone}`}>
            Call
          </a>
        </div>
      </div>

      {refund && refund.duePaise > 0 && (
        <p className="notice err" role="alert">
          <b>
            {o.status === "cancelled" ? "Refund due" : "Check the refund"}: {inr(refund.duePaise)}
          </b>{" "}
          was paid online and this order was {o.status}. In the{" "}
          <a href="https://dashboard.razorpay.com/app/payments" target="_blank" rel="noopener">
            Razorpay dashboard
          </a>
          , open payment {captured.map((p) => p.razorpay_payment_id).join(", ")} and choose Refund.
          {refund.checked ? " This message goes away once Razorpay shows the refund." : " Couldn't reach Razorpay just now to see whether this has been done already."}
        </p>
      )}
      {refund && refund.duePaise === 0 && <p className="notice ok">Refunded {inr(paidPaise)} in Razorpay.</p>}

      <div className="adm-grid">
        <section className="adm-card">
          <h2>Items</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <tbody>
                {o.order_items.map((i: { product_name: string; size: string; qty: number; unit_paise: number; bundle_discount_paise: number; batch_code: string | null }, n: number) => (
                  <tr key={n}>
                    <td>
                      <b>{i.product_name}</b> {PACK_SIZES[i.size as PackSize]?.label}
                      {i.batch_code && <div className="adm-muted">Batch {i.batch_code}</div>}
                    </td>
                    <td className="num">× {i.qty}</td>
                    <td className="num">{inr(i.unit_paise * i.qty)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2}>Subtotal</td>
                  <td className="num">{inr(o.subtotal_paise)}</td>
                </tr>
                {o.bundle_discount_paise > 0 && (
                  <tr>
                    <td colSpan={2}>Bundle savings</td>
                    <td className="num">− {inr(o.bundle_discount_paise)}</td>
                  </tr>
                )}
                {o.coupon_discount_paise > 0 && (
                  <tr>
                    <td colSpan={2}>Coupon {o.coupon_code}</td>
                    <td className="num">− {inr(o.coupon_discount_paise)}</td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2}>Delivery</td>
                  <td className="num">{o.delivery_fee_paise ? inr(o.delivery_fee_paise) : "Free"}</td>
                </tr>
                <tr>
                  <td colSpan={2}>
                    <b>{pay === "paid" ? "Total paid" : closed ? "Total" : pay === "cod" ? (o.status === "delivered" ? "Collected on delivery" : "Collect on delivery") : "Total, not paid yet"}</b>
                  </td>
                  <td className="num">
                    <b>{inr(o.total_paise)}</b>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {payments && payments.length > 0 && (
            <p className="adm-muted">
              Razorpay:{" "}
              {payments.map((p) => `${p.razorpay_payment_id} ${p.status} ${inr(p.amount_paise)}${p.method ? ` (${p.method})` : ""}`).join(" · ")}
            </p>
          )}
        </section>

        <section className="adm-card">
          <h2>Deliver to</h2>
          <p>
            <b>{o.name}</b> · <a href={`tel:${o.phone}`}>{o.phone.replace(/^\+91/, "")}</a>
            <br />
            {o.address}
            {o.landmark && (
              <>
                <br />
                Near {o.landmark}
              </>
            )}
            <br />
            {o.pincode}
            {o.slot && ` · ${o.slot}`}
          </p>
          {o.delivery_lat !== null && (
            <p className="adm-row">
              <a className="btn btn-ghost adm-btn" href={directionsUrl({ lat: Number(o.delivery_lat), lng: Number(o.delivery_lng) })} target="_blank" rel="noopener">
                📍 Directions to the customer&apos;s pin
              </a>
            </p>
          )}
          {o.notes && <p className="notice">Customer note: {o.notes}</p>}
          <ActionForm action={assignOrder} submit="Assign" className="adm-inline adm-noprint">
            <input type="hidden" name="id" value={o.id} />
            <label>
              Delivery by
              <select name="user" defaultValue={o.assigned_to ?? ""}>
                <option value="">Not assigned</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || p.phone} ({p.role})
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        </section>

        <section className="adm-card adm-noprint">
          <h2>Next step</h2>
          {o.status === "pending_payment" && (
            <>
              <p className="adm-muted">The customer hasn&apos;t finished paying. They can still pay from their order page, or you can switch the order to cash on delivery.</p>
              <ActionForm
                action={switchOrderToCod}
                submit="Switch to cash on delivery"
                confirm={`Switch ${o.number} to cash on delivery? ${o.name.split(" ")[0]} pays ${inr(o.total_paise)} at the door.`}
                className="adm-inline"
              >
                <input type="hidden" name="id" value={o.id} />
                <input name="note" placeholder="Note (optional)" />
              </ActionForm>
            </>
          )}
          {s.next.length ? (
            s.next.map((next) => (
              <ActionForm
                key={next}
                action={setOrderStatus}
                submit={ACTION_LABEL[next] ?? next}
                variant={next === "cancelled" || next === "returned" ? "danger" : "primary"}
                confirm={
                  next === "cancelled"
                    ? `Cancel ${o.number}?${o.stock_taken ? " Stock goes back on the shelf." : ""}${paidPaise ? ` ${inr(paidPaise)} was paid online: you'll need to refund it in Razorpay.` : ""}`
                    : next === "returned" && paidPaise
                      ? `Mark ${o.number} returned? ${inr(paidPaise)} was paid online: refund it in Razorpay if you agreed to.`
                      : undefined
                }
                className="adm-inline"
              >
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="status" value={next} />
                <input name="note" placeholder={next === "cancelled" || next === "returned" ? "Reason (required for records)" : "Note (optional)"} required={next === "cancelled" || next === "returned"} />
              </ActionForm>
            ))
          ) : (
            <p className="adm-muted">This order is closed.</p>
          )}
          <PrintButton />
        </section>

        <section className="adm-card">
          <h2>History</h2>
          <ul className="adm-timeline">
            {events?.map((e, n) => (
              <li key={n}>
                <span className="adm-muted">{time.format(new Date(e.at))}</span>
                <span>
                  {statusInfo(e.to_status).label}
                  {e.note && ` · ${e.note}`} <span className="adm-muted">by {who(e.by)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
