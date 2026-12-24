import { connection } from "next/server";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Badge } from "@/components/ui/Badge";
import { istDayStart, requireTeam } from "@/lib/admin";
import { PAY_LABEL, payState, statusInfo } from "@/lib/order-status";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { publishNow } from "./actions";

export const metadata = { title: "Today" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default async function Today() {
  const { db, name } = await requireTeam();
  await connection();
  const since = istDayStart(new Date());
  const [today, open, lowStock, reviews, leads, recent] = await Promise.all([
    db.from("orders").select("total_paise, status").gte("placed_at", since),
    db.from("orders").select("status").in("status", ["placed", "confirmed", "packed", "out_for_delivery", "pending_payment"]),
    db.from("variants").select("size, stock, products(name)").not("stock", "is", null).lte("stock", 5).order("stock"),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("leads").select("id", { count: "exact", head: true }).eq("handled", false),
    db.from("orders").select("id, number, name, status, total_paise, payment_method, placed_at, payments(status)").order("placed_at", { ascending: false }).limit(10),
  ]);
  const counted = (today.data ?? []).filter((o) => !["cancelled", "pending_payment"].includes(o.status));
  const count = (s: string) => (open.data ?? []).filter((o) => o.status === s).length;

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Today</p>
          <h1>Namaste{name ? `, ${name.split(" ")[0]}` : ""}.</h1>
        </div>
        <ActionForm action={publishNow} submit="Refresh shop pages" variant="ghost" inline />
      </div>

      <div className="adm-stats">
        <Link className="adm-stat" href="/admin/orders">
          <b>{counted.length}</b>
          <span>orders today</span>
        </Link>
        <div className="adm-stat">
          <b>{inr(counted.reduce((s, o) => s + o.total_paise, 0))}</b>
          <span>sales today</span>
        </div>
        <Link className={`adm-stat${count("placed") ? " warn" : ""}`} href="/admin/orders?status=placed">
          <b>{count("placed")}</b>
          <span>new, to confirm</span>
        </Link>
        <Link className="adm-stat" href="/admin/orders?status=confirmed">
          <b>{count("confirmed") + count("packed")}</b>
          <span>to pack and send</span>
        </Link>
        <Link className="adm-stat" href="/admin/orders?status=out_for_delivery">
          <b>{count("out_for_delivery")}</b>
          <span>out for delivery</span>
        </Link>
        <Link className={`adm-stat${count("pending_payment") ? " warn" : ""}`} href="/admin/orders?status=pending_payment">
          <b>{count("pending_payment")}</b>
          <span>waiting for payment</span>
        </Link>
        <Link className={`adm-stat${reviews.count ? " warn" : ""}`} href="/admin/reviews">
          <b>{reviews.count ?? 0}</b>
          <span>reviews to check</span>
        </Link>
        <Link className={`adm-stat${leads.count ? " warn" : ""}`} href="/admin/leads">
          <b>{leads.count ?? 0}</b>
          <span>new leads</span>
        </Link>
      </div>

      <div className="adm-grid">
        <section className="adm-card">
          <h2>Latest orders</h2>
          {recent.data?.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table adm-cards">
                <tbody>
                  {recent.data.map((o) => {
                    const s = statusInfo(o.status);
                    return (
                      <tr key={o.id}>
                        <td className="c-order">
                          <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                          <div className="adm-muted">{time.format(new Date(o.placed_at))}</div>
                        </td>
                        <td className="c-cust">{o.name}</td>
                        <td className="c-status">
                          <Badge tone={s.tone}>{s.label}</Badge>
                        </td>
                        <td className="num c-total">
                          {inr(o.total_paise)}
                          <div className="adm-muted">{o.payment_method === "cod" ? "COD" : PAY_LABEL[payState(o.payment_method, o.status, o.payments.map((p) => p.status))]}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="adm-empty">No orders yet.</p>
          )}
        </section>
        <section className="adm-card">
          <h2>Low stock</h2>
          {lowStock.data?.length ? (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {lowStock.data.map((v, i) => (
                <li key={i}>
                  {(v.products as unknown as { name: string }).name} {PACK_SIZES[v.size as PackSize].label}:{" "}
                  <b style={{ color: v.stock === 0 ? "var(--crit)" : "var(--warn)" }}>{v.stock === 0 ? "sold out" : `${v.stock} left`}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-muted">Nothing below 5. Packs without a stock number are not tracked.</p>
          )}
          <Link href="/admin/products">Update stock</Link>
        </section>
      </div>
    </>
  );
}
