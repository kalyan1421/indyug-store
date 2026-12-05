import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { Badge } from "@/components/ui/Badge";
import { checkout, order } from "@/i18n/checkout";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { LANG_TAG, langOf, type Locale, localize } from "@/lib/i18n";
import { getCatalog } from "@/lib/catalog";
import { packImage } from "@/lib/images";
import { getOrderView } from "@/lib/orders.server";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { OrderLoading } from "./OrderLoading";
import { PendingRefresh } from "./PendingRefresh";
import { PurchaseTracker } from "./PurchaseTracker";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/order/[id]">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: order[lang].metaTitle, robots: { index: false, follow: false } };
}

// the delivery journey shown as a progress line; cancelled/returned/pending orders show only the badge
const STEPS = ["placed", "confirmed", "packed", "out_for_delivery", "delivered"] as const;

const placedFmt = (lang: Locale) =>
  new Intl.DateTimeFormat(lang === "en" ? "en-GB" : LANG_TAG[lang], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function OrderPage({ params }: PageProps<"/[lang]/order/[id]">) {
  return (
    <Suspense fallback={<OrderLoading />}>
      <OrderDetails params={params} />
    </Suspense>
  );
}

async function OrderDetails({ params }: { params: PageProps<"/[lang]/order/[id]">["params"] }) {
  const { id } = await params;
  const lang = await langOf(params);
  const t = order[lang];
  const o = await getOrderView(id);
  if (!o) notFound();
  const [label, tone] = t.status[o.status] ?? [o.status, "neutral" as const];
  const s = { label, tone };
  const pending = o.status === "pending_payment";
  const catalog = await getCatalog(lang);
  const byName = new Map(catalog.products.map((p) => [p.name, p]));
  const step = STEPS.indexOf(o.status as (typeof STEPS)[number]);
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
        {step >= 0 && (
          <ol className="ord-steps" aria-label={s.label}>
            {STEPS.map((k, n) => (
              <li key={k} className={n < step ? "done" : n === step ? "now" : undefined} aria-current={n === step ? "step" : undefined}>
                <span className="ord-dot" aria-hidden="true" />
                <span>{(t.status[k] ?? [k])[0]}</span>
              </li>
            ))}
          </ol>
        )}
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
          {o.items.map((i, n) => {
            const p = byName.get(i.productName);
            return (
            <div className="line-item ord-line" key={n}>
              {p ? (
                <Image className="ord-thumb" src={packImage(p, i.size as PackSize, true)} alt="" width={56} height={72} sizes="56px" />
              ) : (
                <span className="ord-thumb" aria-hidden="true" />
              )}
              <div>
                <b>{lang === "te" && p ? p.nameTe : i.productName}</b>
                <span className="muted">
                  {PACK_SIZES[i.size as PackSize]?.label ?? i.size} × {i.qty}
                  {i.batchCode && t.batch(i.batchCode)}
                </span>
              </div>
              <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(i.unitPaise * i.qty)}</b>
            </div>
            );
          })}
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
