import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { Badge } from "@/components/ui/Badge";
import { checkout, order } from "@/i18n/checkout";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { LANG_TAG, localize, type Locale } from "@/lib/i18n";
import { getOrderView } from "@/lib/orders.server";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { PendingRefresh } from "./PendingRefresh";
import { PurchaseTracker } from "./PurchaseTracker";

export async function generateMetadata({ params }: PageProps<"/[lang]/order/[id]">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return { title: order[lang].metaTitle, robots: { index: false, follow: false } };
}

const placedFmt = (lang: Locale) =>
  new Intl.DateTimeFormat(lang === "en" ? "en-GB" : LANG_TAG[lang], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function OrderPage({ params }: PageProps<"/[lang]/order/[id]">) {
  return (
    <Suspense fallback={<OrderLoading params={params} />}>
      <OrderDetails params={params} />
    </Suspense>
  );
}

async function OrderLoading({ params }: { params: PageProps<"/[lang]/order/[id]">["params"] }) {
  const t = order[(await params).lang as Locale];
  return (
    <div className="wrap page-head">
      <p className="eyebrow">{t.loadingEyebrow}</p>
      <h1>{t.loading}</h1>
    </div>
  );
}

async function OrderDetails({ params }: { params: PageProps<"/[lang]/order/[id]">["params"] }) {
  const { id, lang: l } = await params;
  const lang = l as Locale;
  const t = order[lang];
  const o = await getOrderView(id);
  if (!o) notFound();
  const [label, tone] = t.status[o.status] ?? [o.status, "neutral" as const];
  const s = { label, tone };
  const pending = o.status === "pending_payment";
  const cod = o.paymentMethod === "cod";

  return (
    <>
      <div className="wrap page-head">
        <p className="eyebrow">{t.eyebrow(o.number)}</p>
        <h1>{pending ? t.almost : t.thanks(o.name.split(" ")[0])}</h1>
        <p className="lede">{pending ? t.pendingLede : cod ? t.codLede(o.slot, inr(o.totalPaise)) : t.paidLede(inr(o.totalPaise))}</p>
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
          <h2 style={{ fontSize: 24 }}>{t.items}</h2>
          {o.items.map((i, n) => (
            <div className="line-item" key={n} style={{ gridTemplateColumns: "1fr auto" }}>
              <div>
                <b>{i.productName}</b>
                <span className="muted">
                  {PACK_SIZES[i.size as PackSize]?.label ?? i.size} × {i.qty}
                  {i.batchCode && t.batch(i.batchCode)}
                </span>
              </div>
              <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(i.unitPaise * i.qty)}</b>
            </div>
          ))}
          <div className="totals">
            <div>
              <span>{t.subtotal}</span>
              <span>{inr(o.subtotalPaise)}</span>
            </div>
            {o.bundleDiscountPaise > 0 && (
              <div style={{ color: "var(--ok)" }}>
                <span>{t.bundle}</span>
                <span>− {inr(o.bundleDiscountPaise)}</span>
              </div>
            )}
            {o.couponDiscountPaise > 0 && (
              <div style={{ color: "var(--ok)" }}>
                <span>{t.couponLine(o.couponCode ?? "")}</span>
                <span>− {inr(o.couponDiscountPaise)}</span>
              </div>
            )}
            <div>
              <span>{t.delivery}</span>
              <span>{o.deliveryFeePaise ? inr(o.deliveryFeePaise) : t.free}</span>
            </div>
            <div className="grand">
              <span>{cod ? t.toPay : t.paidOnline}</span>
              <span>{inr(o.totalPaise)}</span>
            </div>
          </div>
        </div>
        <div className="summary">
          <h2 style={{ fontSize: 24 }}>{t.deliveryTitle}</h2>
          <p>
            <b>{o.name}</b>
            <br />
            {o.address}
            {o.landmark && (
              <>
                <br />
                {t.near(o.landmark)}
              </>
            )}
            <br />
            {o.pincode} · {o.phone.replace(/^\+91/, "")}
          </p>
          <p className="muted">
            {t.placed(placedFmt(lang).format(new Date(o.placedAt)))}
            {o.slot && ` · ${checkout[lang].slots[o.slot] ?? o.slot}`}
          </p>
          <a className="btn btn-wa btn-block" href={waLink(SITE.whatsapp, `Hi INDYUG, about my order ${o.number}`)} rel="noopener">
            <Icon name="wa" /> {t.questions}
          </a>
          <Link className="link-arrow" href={localize("/shop", lang)}>
            {t.keepShopping}
          </Link>
        </div>
      </div>
    </>
  );
}
