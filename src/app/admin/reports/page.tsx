import { connection } from "next/server";
import { IST_DAY, requireTeam } from "@/lib/admin";
import { istRange, salesReport, type ReportOrder } from "@/lib/reports";
import { inr } from "@/lib/sizes";

export const metadata = { title: "Reports" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  const { db } = await requireTeam();
  await connection();
  const sp = await searchParams;
  const today = IST_DAY.format(new Date());
  const monthStart = today.slice(0, 8) + "01";
  const from = ISO.test(String(sp.from)) ? String(sp.from) : monthStart;
  const to = ISO.test(String(sp.to)) ? String(sp.to) : today;
  const { fromIso, toIso } = istRange(from, to);
  const { data } = await db
    .from("orders")
    .select("number, status, payment_method, total_paise, delivery_fee_paise, coupon_discount_paise, bundle_discount_paise, placed_at, order_items(product_name, size, qty, unit_paise)")
    .gte("placed_at", fromIso)
    .lte("placed_at", toIso)
    .limit(5000);
  const r = salesReport((data ?? []) as ReportOrder[]);
  const csv = `/admin/reports/orders.csv?from=${from}&to=${to}`;

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Reports</p>
          <h1>Sales</h1>
          <p className="adm-muted">Orders that were placed (COD) or paid (online), not cancelled. Dates in India time.</p>
        </div>
        <form className="adm-inline" action="/admin/reports">
          <label>
            From <input type="date" name="from" defaultValue={from} max={today} />
          </label>
          <label>
            To <input type="date" name="to" defaultValue={to} max={today} />
          </label>
          <button className="btn btn-ghost adm-btn" type="submit">
            Show
          </button>
          <a className="btn btn-primary adm-btn" href={csv}>
            Download CSV
          </a>
        </form>
      </div>
      <div className="adm-stats">
        <div className="adm-stat">
          <b>{inr(r.totalPaise)}</b>
          <span>sales</span>
        </div>
        <div className="adm-stat">
          <b>{r.orders}</b>
          <span>orders</span>
        </div>
        <div className="adm-stat">
          <b>{inr(r.averagePaise)}</b>
          <span>average order</span>
        </div>
        <div className="adm-stat">
          <b>{inr(r.codPaise)}</b>
          <span>cash on delivery</span>
        </div>
        <div className="adm-stat">
          <b>{inr(r.onlinePaise)}</b>
          <span>paid online</span>
        </div>
        <div className="adm-stat">
          <b>{inr(r.discountsPaise)}</b>
          <span>given in discounts</span>
        </div>
        <div className="adm-stat">
          <b>{r.cancelled}</b>
          <span>cancelled or returned</span>
        </div>
      </div>
      <div className="adm-grid">
        <section className="adm-card">
          <h2>By oil</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Oil</th>
                  <th className="num">Packs</th>
                  <th className="num">Litres</th>
                  <th className="num">Sales</th>
                </tr>
              </thead>
              <tbody>
                {r.byOil.map((o) => (
                  <tr key={o.name}>
                    <td>{o.name}</td>
                    <td className="num">{o.qty}</td>
                    <td className="num">{o.litres.toFixed(1)}</td>
                    <td className="num">{inr(o.paise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="adm-card">
          <h2>By day</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th className="num">Orders</th>
                  <th className="num">Sales</th>
                </tr>
              </thead>
              <tbody>
                {r.byDay.map((d) => (
                  <tr key={d.day}>
                    <td>{d.day}</td>
                    <td className="num">{d.orders}</td>
                    <td className="num">{inr(d.paise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {!r.orders && <p className="adm-empty adm-card">No sales in this period.</p>}
    </>
  );
}
