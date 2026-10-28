import { ActionForm } from "@/components/admin/ActionForm";
import { Badge } from "@/components/ui/Badge";
import { requireTeam } from "@/lib/admin";
import { directionsUrl } from "@/lib/geo";
import { statusInfo } from "@/lib/order-status";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { deliveryStatus } from "../actions";

export const metadata = { title: "Deliveries" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

/** Phone-first page for the delivery person: today's packed and out-for-delivery orders. */
export default async function Deliveries() {
  const { db, role, user } = await requireTeam(["owner", "staff", "delivery"]);
  let query = db
    .from("orders")
    .select("id, number, name, phone, address, landmark, pincode, slot, status, total_paise, payment_method, notes, delivery_lat, delivery_lng, order_items(product_name, size, qty)")
    .in("status", ["packed", "out_for_delivery"])
    .order("pincode");
  if (role === "delivery") query = query.eq("assigned_to", user.id); // RLS also limits them to these
  const { data: orders } = await query;

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Deliveries</p>
          <h1>{role === "delivery" ? "Your deliveries" : "Packed and on the road"}</h1>
        </div>
      </div>
      {!orders?.length && <p className="adm-empty adm-card">Nothing to deliver right now.</p>}
      <div className="adm-grid">
        {orders?.map((o) => {
          const pinned = o.delivery_lat !== null && o.delivery_lng !== null;
          const maps = pinned
            ? directionsUrl({ lat: Number(o.delivery_lat), lng: Number(o.delivery_lng) })
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.pincode}, Hyderabad`)}`;
          return (
            <article key={o.id} className="adm-card">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <b>
                  {o.number} · {o.pincode}
                </b>
                <Badge tone={statusInfo(o.status).tone}>{statusInfo(o.status).label}</Badge>
              </div>
              <p style={{ margin: 0 }}>
                <b>{o.name}</b>
                <br />
                {o.address}
                {o.landmark && `, near ${o.landmark}`}
                {o.slot && <span className="adm-muted"> · {o.slot}</span>}
              </p>
              <p style={{ margin: 0 }}>{o.order_items.map((i) => `${i.product_name} ${PACK_SIZES[i.size as PackSize]?.label ?? i.size} × ${i.qty}`).join(", ")}</p>
              {o.notes && <p className="notice" style={{ margin: 0 }}>{o.notes}</p>}
              <p style={{ margin: 0, fontSize: 18 }}>
                {o.payment_method === "cod" ? (
                  <>
                    Collect <b>{inr(o.total_paise)}</b>
                  </>
                ) : (
                  <>Paid online, collect nothing</>
                )}
              </p>
              <div className="adm-row">
                <a className="btn btn-ghost adm-btn" href={`tel:${o.phone}`}>
                  Call
                </a>
                <a className="btn btn-ghost adm-btn" href={maps} target="_blank" rel="noopener">
                  {pinned ? "Directions to pin" : "Map"}
                </a>
                <ActionForm action={deliveryStatus} submit={o.status === "packed" ? "Start delivery" : "Delivered"} inline>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="status" value={o.status === "packed" ? "out_for_delivery" : "delivered"} />
                </ActionForm>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
