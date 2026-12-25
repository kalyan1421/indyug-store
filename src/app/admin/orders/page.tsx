import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { requireTeam } from "@/lib/admin";
import { waLink } from "@/lib/format";
import { ORDER_STATUS, PAY_LABEL, payState, statusInfo, type OrderStatus } from "@/lib/order-status";
import { inr } from "@/lib/sizes";

export const metadata = { title: "Orders" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const time = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const TABS: (OrderStatus | "open" | "all")[] = ["open", "placed", "confirmed", "packed", "out_for_delivery", "pending_payment", "delivered", "cancelled", "all"];
const OPEN: OrderStatus[] = ["placed", "confirmed", "packed", "out_for_delivery"];

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  const { db } = await requireTeam();
  const sp = await searchParams;
  const tab = (TABS as string[]).includes(String(sp.status)) ? (String(sp.status) as (typeof TABS)[number]) : "open";
  const q = String(sp.q ?? "").trim().slice(0, 40);

  let query = db
    .from("orders")
    .select("id, number, name, phone, pincode, status, total_paise, payment_method, slot, placed_at, assigned_to, order_items(product_name, size, qty), payments(status)")
    .order("placed_at", { ascending: tab === "open" && !q })
    .limit(200);
  if (q) {
    // A search looks through every order, whatever tab it started from.
    const digits = q.replace(/\D/g, "");
    query = /^IY-?\d+$/i.test(q)
      ? query.eq("number", q.toUpperCase().replace(/^IY-?/, "IY-"))
      : digits.length >= 4
        ? query.or(`phone.like.%${digits.slice(-10)}%,number.eq.IY-${digits}`) // digits only, so safe inside or()
        : query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  } else if (tab === "open") query = query.in("status", OPEN);
  else if (tab !== "all") query = query.eq("status", tab);
  const [{ data: orders, error }, counts] = await Promise.all([query, db.from("orders").select("status").in("status", [...OPEN, "pending_payment"])]);
  const n = (s: string) => (counts.data ?? []).filter((o) => (s === "open" ? OPEN.includes(o.status as OrderStatus) : o.status === s)).length;

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Orders</p>
          <h1>{q ? `Results for “${q}”` : tab === "open" ? "Open orders" : tab === "all" ? "All orders" : statusInfo(tab).label}</h1>
        </div>
        <form className="adm-inline" action="/admin/orders">
          <input type="hidden" name="status" value={tab} /> {/* "Clear" comes back to this tab */}
          <input name="q" defaultValue={q} placeholder="IY-1001, mobile or name" aria-label="Search orders" />
          <button className="btn btn-ghost adm-btn" type="submit">
            Search
          </button>
          {q && (
            <Link className="btn btn-ghost adm-btn" href={`/admin/orders?status=${tab}`}>
              Clear
            </Link>
          )}
        </form>
      </div>
      <nav className="adm-tabs" aria-label="Order status">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/orders?status=${t}`} aria-current={!q && t === tab ? "page" : undefined}>
            {t === "open" ? "Open" : t === "all" ? "All" : ORDER_STATUS[t].label}
            {(t === "open" || OPEN.includes(t as OrderStatus) || t === "pending_payment") && <small>{n(t)}</small>}
          </Link>
        ))}
      </nav>
      {error && <p className="notice err">Couldn&apos;t load orders.</p>}
      <div className="adm-table-wrap">
        <table className="adm-table adm-cards">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Status</th>
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders?.map((o) => {
              const s = statusInfo(o.status);
              return (
                <tr key={o.id}>
                  <td className="c-order">
                    <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                    <div className="adm-muted">{time.format(new Date(o.placed_at))}</div>
                  </td>
                  <td className="c-cust">
                    {o.name}
                    <div className="adm-muted">
                      {o.phone.replace(/^\+91/, "")} · {o.pincode}
                      {o.slot && ` · ${o.slot}`}
                    </div>
                    <a
                      className="adm-wa"
                      href={waLink(o.phone.replace("+", ""), `Namaste ${o.name.split(" ")[0]}, this is INDYUG about your order ${o.number}. `)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>
                  </td>
                  <td className="c-items" style={{ maxWidth: 280 }}>
                    {o.order_items.map((i) => `${i.product_name} ${i.size} × ${i.qty}`).join(", ")}
                  </td>
                  <td className="c-status">
                    <Badge tone={s.tone}>{s.label}</Badge>
                    {!o.assigned_to && ["packed", "confirmed"].includes(o.status) && <div className="adm-muted">not assigned</div>}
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
        {!orders?.length && <p className="adm-empty">{q ? "No order matches that. Try the order number, mobile or name." : "No orders here."}</p>}
      </div>
    </>
  );
}
