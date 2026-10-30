import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { Badge } from "@/components/ui/Badge";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { getOrderView } from "@/lib/orders.server";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { PendingRefresh } from "./PendingRefresh";
import { PurchaseTracker } from "./PurchaseTracker";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

const STATUS: Record<string, { label: string; tone: "ok" | "warn" | "crit" | "teal" | "neutral" }> = {
  pending_payment: { label: "Waiting for payment", tone: "warn" },
  placed: { label: "Order placed", tone: "ok" },
  confirmed: { label: "Confirmed", tone: "ok" },
  packed: { label: "Packed", tone: "teal" },
  out_for_delivery: { label: "Out for delivery", tone: "teal" },
  delivered: { label: "Delivered", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "crit" },
  returned: { label: "Returned", tone: "neutral" },
};

const placedAt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="wrap page-head">
          <p className="eyebrow">Your order</p>
          <h1>Loading your order…</h1>
        </div>
      }
    >
      <OrderDetails params={params} />
    </Suspense>
  );
}

async function OrderDetails({ params }: { params: PageProps<"/order/[id]">["params"] }) {
  const { id } = await params;
  const o = await getOrderView(id);
  if (!o) notFound();
  const s = STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
  const pending = o.status === "pending_payment";
  const cod = o.paymentMethod === "cod";

  return (
    <>
      <div className="wrap page-head">
        <p className="eyebrow">Order {o.number}</p>
        <h1>{pending ? "Almost there." : `Thank you, ${o.name.split(" ")[0]}.`}</h1>
        <p className="lede">
          {pending
            ? "We're waiting for Razorpay to confirm your payment. This page updates by itself."
            : cod
              ? `We'll deliver ${o.slot ? `in the ${o.slot.toLowerCase()} slot` : "soon"} and you pay ${inr(o.totalPaise)} in cash or UPI at the door.`
              : `Your payment of ${inr(o.totalPaise)} is received. We'll confirm the delivery time on WhatsApp.`}
        </p>
        <p style={{ marginTop: 12 }}>
          <Badge tone={s.tone}>{s.label}</Badge>
        </p>
      </div>
      {pending && <PendingRefresh />}
      {!pending && o.status !== "cancelled" && (
        <PurchaseTracker
          number={o.number}
          totalPaise={o.totalPaise}
          deliveryFeePaise={o.deliveryFeePaise}
          coupon={o.couponCode}
          paymentMethod={o.paymentMethod}
          items={o.items}
        />
      )}
      <div className="wrap checkout" style={{ paddingTop: 0 }}>
        <div className="summary">
          <h2 style={{ fontSize: 24 }}>Items</h2>
          {o.items.map((i, n) => (
            <div className="line-item" key={n} style={{ gridTemplateColumns: "1fr auto" }}>
              <div>
                <b>{i.productName}</b>
                <span className="muted">
                  {PACK_SIZES[i.size as PackSize]?.label ?? i.size} × {i.qty}
                  {i.batchCode && ` · batch ${i.batchCode}`}
                </span>
              </div>
              <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(i.unitPaise * i.qty)}</b>
            </div>
          ))}
          <div className="totals">
            <div>
              <span>Subtotal</span>
              <span>{inr(o.subtotalPaise)}</span>
            </div>
            {o.bundleDiscountPaise > 0 && (
              <div style={{ color: "var(--ok)" }}>
                <span>Bundle savings</span>
                <span>− {inr(o.bundleDiscountPaise)}</span>
              </div>
            )}
            {o.couponDiscountPaise > 0 && (
              <div style={{ color: "var(--ok)" }}>
                <span>Coupon {o.couponCode}</span>
                <span>− {inr(o.couponDiscountPaise)}</span>
              </div>
            )}
            <div>
              <span>Delivery</span>
              <span>{o.deliveryFeePaise ? inr(o.deliveryFeePaise) : "Free"}</span>
            </div>
            <div className="grand">
              <span>{cod ? "To pay on delivery" : "Paid online"}</span>
              <span>{inr(o.totalPaise)}</span>
            </div>
          </div>
        </div>
        <div className="summary">
          <h2 style={{ fontSize: 24 }}>Delivery</h2>
          <p>
            <b>{o.name}</b>
            <br />
            {o.address}
            {o.landmark && (
              <>
                <br />
                Near {o.landmark}
              </>
            )}
            <br />
            {o.pincode} · {o.phone.replace(/^\+91/, "")}
          </p>
          <p className="muted">
            Placed {placedAt.format(new Date(o.placedAt))}
            {o.slot && ` · ${o.slot}`}
          </p>
          <a className="btn btn-wa btn-block" href={waLink(SITE.whatsapp, `Hi INDYUG, about my order ${o.number}`)} rel="noopener">
            <Icon name="wa" /> Questions? WhatsApp us
          </a>
          <Link className="link-arrow" href="/shop">
            Keep shopping
          </Link>
        </div>
      </div>
    </>
  );
}
