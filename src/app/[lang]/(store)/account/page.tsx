import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/format";
import { inr } from "@/lib/sizes";
import { authClient, currentUser } from "@/lib/supabase/auth";
import { signOutAction } from "./actions";
import { AddPhone, AddressBook, NameForm, type Address } from "./AccountForms";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

const STATUS: Record<string, [string, "ok" | "warn" | "crit" | "teal" | "neutral"]> = {
  pending_payment: ["Waiting for payment", "warn"],
  placed: ["Placed", "ok"],
  confirmed: ["Confirmed", "ok"],
  packed: ["Packed", "teal"],
  out_for_delivery: ["Out for delivery", "teal"],
  delivered: ["Delivered", "ok"],
  cancelled: ["Cancelled", "crit"],
  returned: ["Returned", "neutral"],
};

export default function AccountPage() {
  return (
    <>
      <PageHead eyebrow="Your account" title="Orders and addresses" />
      <div className="wrap">
        <Suspense fallback={<p className="muted" style={{ paddingBottom: 72 }}>Loading your account…</p>}>
          <AccountView />
        </Suspense>
      </div>
    </>
  );
}

async function AccountView() {
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) redirect("/login?next=/account");

  // RLS limits every query to this customer's own rows.
  const [profile, orders, addresses] = await Promise.all([
    db.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    db.from("orders").select("id, number, status, total_paise, placed_at, order_items(product_name, size, qty)").order("placed_at", { ascending: false }).limit(50),
    db.from("addresses").select("id, label, name, phone, address, landmark, pincode, is_default").order("is_default", { ascending: false }).order("created_at"),
  ]);
  const name = profile.data?.full_name ?? user.name ?? "";
  const phone = profile.data?.phone ?? user.phone;

  return (
    <div className="account-grid">
      <section className="summary" aria-labelledby="orders-title">
        <h2 id="orders-title" style={{ fontSize: 24 }}>
          Your orders
        </h2>
        {orders.data?.length ? (
          <div>
            {orders.data.map((o) => (
              <Link key={o.id} className="order-row" href={`/order/${o.id}`}>
                <b>{o.number}</b>
                <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(o.total_paise)}</b>
                <span className="muted" style={{ fontSize: 14 }}>
                  {fmtDate(o.placed_at)} · {o.order_items.map((i) => `${i.product_name} × ${i.qty}`).join(", ")}
                </span>
                <span>
                  <Badge tone={(STATUS[o.status] ?? [o.status, "neutral"])[1]}>{(STATUS[o.status] ?? [o.status])[0]}</Badge>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty" style={{ margin: 0 }}>
            <b>No orders yet.</b>
            <p className="muted">
              {phone
                ? "Orders you place while signed in, or as a guest with this mobile number, show up here."
                : "Add your mobile number to see orders you placed as a guest."}
            </p>
            <Link className="btn btn-primary" href="/shop">
              Shop oils
            </Link>
          </div>
        )}
      </section>

      <div style={{ display: "grid", gap: 24 }}>
        <section className="summary" aria-labelledby="me-title">
          <h2 id="me-title" style={{ fontSize: 24 }}>
            You
          </h2>
          <NameForm name={name} />
          <div>
            <b>Mobile</b>
            {phone ? (
              <p>{phone.replace(/^\+91/, "")} · verified</p>
            ) : (
              <>
                <p className="muted" style={{ fontSize: 14 }}>
                  Add and verify your mobile to see orders you placed as a guest.
                </p>
                <AddPhone />
              </>
            )}
          </div>
          {user.email && (
            <p>
              <b>Email</b>
              <br />
              {user.email}
            </p>
          )}
          <form action={signOutAction}>
            <button className="btn btn-ghost" type="submit">
              Sign out
            </button>
          </form>
        </section>

        <section className="summary" aria-labelledby="addr-title">
          <h2 id="addr-title" style={{ fontSize: 24 }}>
            Addresses
          </h2>
          <AddressBook addresses={(addresses.data ?? []) as Address[]} defaultName={name} defaultPhone={phone ?? ""} />
        </section>
      </div>
    </div>
  );
}
