import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SITE } from "@/lib/brand";
import { LANG_TAG, langOf, type Locale } from "@/lib/i18n";
import { getOrderView } from "@/lib/orders.server";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { PrintButton } from "./PrintButton";

// Printable invoice for an order. Same access as the order page: anyone with the order link (a random id).
// Not a GST tax invoice: add GSTIN, HSN and the tax split here once Satish confirms GST registration.

export const instant = false;

const T = {
  en: {
    title: "Invoice",
    order: "Order",
    date: "Date",
    billTo: "Bill to",
    item: "Item",
    qty: "Qty",
    rate: "Rate",
    amount: "Amount",
    subtotal: "Subtotal",
    bundle: "Bundle savings",
    coupon: "Coupon",
    delivery: "Delivery",
    free: "Free",
    total: "Total",
    paid: "Paid online",
    unpaid: "Not paid",
    cancelled: "This order was cancelled.",
    returned: "This order was returned.",
    cod: "Cash on delivery",
    status: "Payment",
    print: "Print / save as PDF",
    thanks: "Thank you for choosing INDYUG.",
    incl: "Prices include all taxes.",
  },
  te: {
    title: "ఇన్వాయిస్",
    order: "ఆర్డర్",
    date: "తేదీ",
    billTo: "బిల్లు",
    item: "వస్తువు",
    qty: "సంఖ్య",
    rate: "ధర",
    amount: "మొత్తం",
    subtotal: "ఉప మొత్తం",
    bundle: "బండిల్ తగ్గింపు",
    coupon: "కూపన్",
    delivery: "డెలివరీ",
    free: "ఉచితం",
    total: "మొత్తం",
    paid: "ఆన్‌లైన్‌లో చెల్లించారు",
    unpaid: "చెల్లించలేదు",
    cancelled: "ఈ ఆర్డర్ రద్దయింది.",
    returned: "ఈ ఆర్డర్ తిరిగి వచ్చింది.",
    cod: "క్యాష్ ఆన్ డెలివరీ",
    status: "చెల్లింపు",
    print: "ప్రింట్ / PDFగా సేవ్",
    thanks: "INDYUGను ఎంచుకున్నందుకు ధన్యవాదాలు.",
    incl: "ధరల్లో అన్ని పన్నులు కలిపి ఉన్నాయి.",
  },
} satisfies Record<Locale, Record<string, string>>;

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/order/[id]/invoice">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: T[lang].title, robots: { index: false, follow: false } };
}

export default function InvoicePage({
  params,
}: PageProps<"/[lang]/order/[id]/invoice">) {
  return (
    <Suspense fallback={<div className="wrap" style={{ padding: "48px 0" }} />}>
      <Invoice params={params} />
    </Suspense>
  );
}

async function Invoice({
  params,
}: {
  params: PageProps<"/[lang]/order/[id]/invoice">["params"];
}) {
  const { id } = await params;
  const lang = await langOf(params);
  const t = T[lang];
  const o = await getOrderView(id);
  if (!o || o.status === "pending_payment") notFound();
  const date = new Intl.DateTimeFormat(
    lang === "en" ? "en-GB" : LANG_TAG[lang],
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    },
  ).format(new Date(o.placedAt));
  const size = (s: string) => PACK_SIZES[s as PackSize]?.label ?? s;
  const rows: [string, string][] = [[t.subtotal, inr(o.subtotalPaise)]];
  if (o.bundleDiscountPaise)
    rows.push([t.bundle, `− ${inr(o.bundleDiscountPaise)}`]);
  if (o.couponDiscountPaise)
    rows.push([
      `${t.coupon} ${o.couponCode ?? ""}`,
      `− ${inr(o.couponDiscountPaise)}`,
    ]);
  rows.push([
    t.delivery,
    o.deliveryFeePaise ? inr(o.deliveryFeePaise) : t.free,
  ]);
  const cell = {
    padding: "8px 6px",
    borderBottom: "1px solid var(--line, #e6dccf)",
  } as const;
  const num = {
    ...cell,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
  } as const;

  return (
    <div className="wrap invoice" style={{ paddingTop: 40, paddingBottom: 72 }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 24,
            flexWrap: "wrap",
            alignItems: "flex-start",
          }}
        >
          <div>
            <p
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 2,
                margin: 0,
              }}
            >
              INDYUG
            </p>
            <p style={{ margin: "4px 0 0" }}>{SITE.legal}</p>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              {SITE.address}
              <br />
              {SITE.phone} · FSSAI {SITE.fssai}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <h1 style={{ fontSize: 28, margin: 0 }}>{t.title}</h1>
            <p style={{ margin: "4px 0 0" }}>
              {t.order} <b>{o.number}</b>
            </p>
            <p style={{ margin: 0 }}>
              {t.date}: {date}
            </p>
          </div>
        </div>

        <div style={{ marginTop: 28 }}>
          <p className="eyebrow" style={{ margin: 0 }}>
            {t.billTo}
          </p>
          <p style={{ margin: "4px 0 0" }}>
            <b>{o.name}</b>, {o.phone.replace(/^\+91/, "")}
            <br />
            {[o.address, o.landmark, o.pincode].filter(Boolean).join(", ")}
          </p>
        </div>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 24,
            fontSize: 15,
          }}
        >
          <thead>
            <tr>
              <th style={{ ...cell, textAlign: "left" }}>{t.item}</th>
              <th style={num}>{t.qty}</th>
              <th style={num}>{t.rate}</th>
              <th style={num}>{t.amount}</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i, n) => (
              <tr key={n}>
                <td style={cell}>
                  {i.productName} · {size(i.size)}
                </td>
                <td style={num}>{i.qty}</td>
                <td style={num}>{inr(i.unitPaise)}</td>
                <td style={num}>{inr(i.unitPaise * i.qty)}</td>
              </tr>
            ))}
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td colSpan={3} style={{ ...num, borderBottom: 0 }}>
                  {k}
                </td>
                <td style={{ ...num, borderBottom: 0 }}>{v}</td>
              </tr>
            ))}
            <tr>
              <td
                colSpan={3}
                style={{ ...num, fontWeight: 700, borderBottom: 0 }}
              >
                {t.total}
              </td>
              <td style={{ ...num, fontWeight: 700, borderBottom: 0 }}>
                {inr(o.totalPaise)}
              </td>
            </tr>
          </tbody>
        </table>

        <p style={{ marginTop: 16 }}>
          {t.status}: {o.pay === "cod" ? t.cod : o.pay === "paid" ? t.paid : t.unpaid}
          {(o.status === "cancelled" || o.status === "returned") && <> · <b>{t[o.status]}</b></>}
        </p>
        <p className="muted" style={{ fontSize: 14 }}>
          {t.incl} {t.thanks}
        </p>
        <p style={{ marginTop: 24 }}>
          <PrintButton label={t.print} />
        </p>
      </div>
    </div>
  );
}
