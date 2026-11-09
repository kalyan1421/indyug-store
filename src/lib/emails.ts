// Email content, pure and testable: order → { subject, html, text }. Sending is in email.server.ts.
// Inline styles only (mail clients drop <style>), one column, works without images.

import { checkout } from "@/i18n/checkout";
import { email } from "@/i18n/email";
import { SITE } from "./brand";
import type { Locale } from "./i18n";
import { localize } from "./i18n";
import type { OrderView } from "./orders.server";
import { inr, PACK_SIZES } from "./sizes";
import type { PackSize } from "./types";

export type Email = { subject: string; html: string; text: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const sizeLabel = (size: string) => PACK_SIZES[size as PackSize]?.label ?? size;

const C = { ink: "#261b13", muted: "#6b5d52", line: "#e6dccf", gold: "#c48b4a", bg: "#f6f1ea" };

function layout(lang: Locale, body: string): string {
  return `<!doctype html><html lang="${lang === "te" ? "te-IN" : "en-IN"}"><body style="margin:0;background:${C.bg};font-family:Arial,Helvetica,sans-serif;color:${C.ink}">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="font-size:20px;font-weight:bold;letter-spacing:2px;margin:0 0 16px">INDYUG</p>
<div style="background:#fff;border:1px solid ${C.line};border-radius:12px;padding:24px">${body}</div>
<p style="font-size:12px;color:${C.muted};margin:16px 0 0">${esc(SITE.legal)} · ${esc(SITE.address)} · FSSAI ${esc(SITE.fssai)}</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0 0"><a href="${esc(href)}" style="background:${C.ink};color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">${esc(label)}</a></p>`;

/** Sent to the customer once the order is placed (COD) or paid (online). */
export function orderConfirmationEmail(o: OrderView, lang: Locale, siteUrl: string): Email {
  const t = email[lang];
  const link = new URL(localize(`/order/${o.id}`, lang), siteUrl).toString();
  const invoice = invoiceUrl(o.id, lang, siteUrl);
  const slot = o.slot ? (checkout[lang].slots[o.slot] ?? o.slot) : null;
  const pay = o.paymentMethod === "cod" ? t.payCod(inr(o.totalPaise)) : t.payOnline;

  const totals: [string, string][] = [[t.subtotal, inr(o.subtotalPaise)]];
  if (o.bundleDiscountPaise) totals.push([t.bundle, `− ${inr(o.bundleDiscountPaise)}`]);
  if (o.couponDiscountPaise) totals.push([t.coupon(o.couponCode ?? ""), `− ${inr(o.couponDiscountPaise)}`]);
  totals.push([t.delivery, o.deliveryFeePaise ? inr(o.deliveryFeePaise) : t.free]);

  const address = [o.address, o.landmark, o.pincode].filter(Boolean).join(", ");
  const cell = "padding:8px 0;border-bottom:1px solid " + C.line;
  const rows = o.items
    .map(
      (i) =>
        `<tr><td style="${cell}">${esc(i.productName)} · ${esc(sizeLabel(i.size))}</td><td style="${cell};text-align:center">${i.qty}</td><td style="${cell};text-align:right">${inr(i.unitPaise * i.qty)}</td></tr>`,
    )
    .join("");
  const totalRows = totals.map(([k, v]) => `<tr><td colspan="2" style="padding:4px 0;color:${C.muted}">${esc(k)}</td><td style="padding:4px 0;text-align:right">${esc(v)}</td></tr>`).join("");

  const html = layout(
    lang,
    `<p style="margin:0 0 8px">${esc(t.hello(o.name))}</p>
<p style="margin:0 0 16px;color:${C.muted}">${esc(t.thanks)}</p>
<p style="margin:0 0 12px;font-size:18px"><b>${esc(t.orderNo)} ${esc(o.number)}</b></p>
<table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px">
<tr><th style="text-align:left;${cell}">${esc(t.item)}</th><th style="${cell}">${esc(t.qty)}</th><th style="text-align:right;${cell}">${esc(t.amount)}</th></tr>
${rows}${totalRows}
<tr><td colspan="2" style="padding:8px 0;font-weight:bold">${esc(t.total)}</td><td style="padding:8px 0;text-align:right;font-weight:bold">${inr(o.totalPaise)}</td></tr>
</table>
<p style="margin:16px 0 4px"><b>${esc(t.deliverTo)}</b><br>${esc(o.name)}, ${esc(o.phone.replace(/^\+91/, ""))}<br>${esc(address)}</p>
${slot ? `<p style="margin:8px 0 0"><b>${esc(t.slot)}</b>: ${esc(slot)}</p>` : ""}
<p style="margin:16px 0 0;padding:12px;background:${C.bg};border-radius:8px">${esc(pay)}</p>
${button(link, t.track)}
<p style="margin:12px 0 0"><a href="${esc(invoice)}" style="color:${C.ink}">${esc(t.invoice)}</a></p>
<p style="margin:24px 0 0;font-size:13px;color:${C.muted}">${esc(t.help(SITE.phone))}</p>`,
  );

  const text = [
    t.hello(o.name),
    t.thanks,
    "",
    `${t.orderNo} ${o.number}`,
    ...o.items.map((i) => `- ${i.productName} ${sizeLabel(i.size)} × ${i.qty}: ${inr(i.unitPaise * i.qty)}`),
    ...totals.map(([k, v]) => `${k}: ${v}`),
    `${t.total}: ${inr(o.totalPaise)}`,
    "",
    `${t.deliverTo}: ${o.name}, ${o.phone.replace(/^\+91/, "")}, ${address}`,
    ...(slot ? [`${t.slot}: ${slot}`] : []),
    pay,
    "",
    `${t.track}: ${link}`,
    `${t.invoice}: ${invoice}`,
    t.help(SITE.phone),
  ].join("\n");

  return { subject: t.orderSubject(o.number), html, text };
}

/** Short heads-up for the team (ORDER_ALERT_EMAIL), always in English. */
export function newOrderAlertEmail(o: OrderView, siteUrl: string): Email {
  const link = new URL(`/admin/orders/${o.id}`, siteUrl).toString();
  const pay = o.paymentMethod === "cod" ? "COD" : "Paid online";
  const lines = o.items.map((i) => `${i.productName} ${sizeLabel(i.size)} × ${i.qty}`);
  const subject = `New order ${o.number}: ${inr(o.totalPaise)} (${pay}), ${o.pincode}`;
  const text = [subject, "", ...lines, "", `${o.name}, ${o.phone}`, `${o.address}, ${o.pincode}`, o.slot ? `Slot: ${o.slot}` : "", "", link].filter((l, i, a) => l || a[i - 1]).join("\n");
  const html = layout(
    "en",
    `<p style="margin:0 0 12px;font-size:18px"><b>${esc(subject)}</b></p><p style="margin:0">${lines.map(esc).join("<br>")}</p>
<p style="margin:12px 0 0">${esc(o.name)}, ${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.pincode)}${o.slot ? `<br>Slot: ${esc(o.slot)}` : ""}</p>${button(link, "Open in admin")}`,
  );
  return { subject, html, text };
}

export type RefundReason = "paid_after_cancel" | "duplicate_payment" | "amount_mismatch";

const REFUND_WHY: Record<RefundReason, string> = {
  paid_after_cancel: "was paid after the order had been cancelled",
  duplicate_payment: "is a second payment on an order that was already paid",
  amount_mismatch: "does not match the order total, so the order was not placed",
};

/** Team alert (ORDER_ALERT_EMAIL) when money was taken that has to go back: refund it in the Razorpay dashboard. */
export function refundAlertEmail(o: OrderView, payment: { id: string; amountPaise: number }, reason: RefundReason, siteUrl: string): Email {
  const link = new URL(`/admin/orders/${o.id}`, siteUrl).toString();
  const subject = `Refund needed: ${inr(payment.amountPaise)} on order ${o.number}`;
  const why = `Payment ${payment.id} (${inr(payment.amountPaise)}) ${REFUND_WHY[reason]}.`;
  const todo = "Refund it in Razorpay → Transactions → Payments, then call the customer.";
  const text = [subject, "", why, todo, "", `${o.name}, ${o.phone}`, "", link].join("\n");
  const html = layout(
    "en",
    `<p style="margin:0 0 12px;font-size:18px"><b>${esc(subject)}</b></p><p style="margin:0">${esc(why)}</p><p style="margin:12px 0 0">${esc(todo)}</p>
<p style="margin:12px 0 0">${esc(o.name)}, ${esc(o.phone)}</p>${button(link, "Open in admin")}`,
  );
  return { subject, html, text };
}

/** Sent once, the first time an account signs in. */
export function welcomeEmail(name: string | null, lang: Locale, siteUrl: string): Email {
  const t = email[lang];
  const shop = new URL(localize("/shop", lang), siteUrl).toString();
  const hello = t.hello(name?.trim() || (lang === "te" ? "మిత్రమా" : "there"));
  const html = layout(
    lang,
    `<p style="margin:0 0 8px">${esc(hello)}</p><p style="margin:0;color:${C.muted}">${esc(t.welcomeBody)}</p>${button(shop, t.welcomeCta)}
<p style="margin:24px 0 0;font-size:13px;color:${C.muted}">${esc(t.welcomeFooter)}<br>${esc(t.help(SITE.phone))}</p>`,
  );
  const text = [hello, t.welcomeBody, "", `${t.welcomeCta}: ${shop}`, "", t.welcomeFooter, t.help(SITE.phone)].join("\n");
  return { subject: t.welcomeSubject, html, text };
}

export const invoiceUrl = (orderId: string, lang: Locale, siteUrl: string) => new URL(localize(`/order/${orderId}/invoice`, lang), siteUrl).toString();

export type StatusEmailKind = "out_for_delivery" | "delivered";
export const STATUS_EMAILS: StatusEmailKind[] = ["out_for_delivery", "delivered"];

/** Customer update when the order leaves with the delivery team, and when it is delivered. */
export function orderStatusEmail(o: OrderView, kind: StatusEmailKind, lang: Locale, siteUrl: string): Email {
  const t = email[lang];
  const link = new URL(localize(`/order/${o.id}`, lang), siteUrl).toString();
  const invoice = invoiceUrl(o.id, lang, siteUrl);
  const hello = t.hello(o.name);
  const out = kind === "out_for_delivery";
  const subject = out ? t.outSubject(o.number) : t.deliveredSubject(o.number);
  const lines = out
    ? [t.outBody, ...(o.paymentMethod === "cod" ? [t.outCod(inr(o.totalPaise))] : [])]
    : [t.deliveredBody, t.deliveredReview];
  const items = o.items.map((i) => `${i.productName} · ${sizeLabel(i.size)} × ${i.qty}`);
  const html = layout(
    lang,
    `<p style="margin:0 0 8px">${esc(hello)}</p>
<p style="margin:0 0 12px;font-size:18px"><b>${esc(t.orderNo)} ${esc(o.number)}</b></p>
${lines.map((l) => `<p style="margin:0 0 8px;color:${C.muted}">${esc(l)}</p>`).join("")}
<p style="margin:12px 0 0;font-size:14px">${items.map(esc).join("<br>")}</p>
${button(link, out ? t.trackLive : t.track)}
<p style="margin:12px 0 0"><a href="${esc(invoice)}" style="color:${C.ink}">${esc(t.invoice)}</a></p>
<p style="margin:24px 0 0;font-size:13px;color:${C.muted}">${esc(t.help(SITE.phone))}</p>`,
  );
  const text = [hello, "", `${t.orderNo} ${o.number}`, ...lines, "", ...items, "", `${out ? t.trackLive : t.track}: ${link}`, `${t.invoice}: ${invoice}`, t.help(SITE.phone)].join("\n");
  return { subject, html, text };
}

/**
 * Very small, safe formatting for offer emails written in the admin: blank line = new paragraph,
 * **bold**, and bare https:// links. Everything else is escaped.
 */
export function simpleFormat(body: string): { html: string; text: string } {
  const paras = body.replace(/\r\n/g, "\n").trim().split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const inline = (p: string) =>
    esc(p)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:${C.ink}">${u}</a>`)
      .replace(/\n/g, "<br>");
  return {
    html: paras.map((p) => `<p style="margin:0 0 12px;line-height:1.5">${inline(p)}</p>`).join(""),
    text: paras.map((p) => p.replace(/\*\*(.+?)\*\*/g, "$1")).join("\n\n"),
  };
}

export type Broadcast = { subject: string; body: string; ctaLabel?: string | null; ctaUrl?: string | null };

/** Offer / update email to one opted-in customer, with the unsubscribe link in the footer. */
export function broadcastEmail(b: Broadcast, name: string | null, unsubUrl: string, lang: Locale = "en"): Email {
  const t = email[lang];
  const hello = t.hello(name?.trim() || (lang === "te" ? "మిత్రమా" : "there"));
  const f = simpleFormat(b.body);
  const cta = b.ctaLabel && b.ctaUrl ? button(b.ctaUrl, b.ctaLabel) : "";
  const html = layout(
    lang,
    `<p style="margin:0 0 12px">${esc(hello)}</p>${f.html}${cta}
<p style="margin:24px 0 0;font-size:13px;color:${C.muted}">${esc(t.help(SITE.phone))}</p>
<p style="margin:16px 0 0;font-size:12px;color:${C.muted}">${esc(t.whyThis)} <a href="${esc(unsubUrl)}" style="color:${C.muted}">${esc(t.unsubscribe)}</a></p>`,
  );
  const text = [hello, "", f.text, ...(cta ? ["", `${b.ctaLabel}: ${b.ctaUrl}`] : []), "", t.help(SITE.phone), "", `${t.whyThis} ${t.unsubscribe}: ${unsubUrl}`].join("\n");
  return { subject: b.subject, html, text };
}
