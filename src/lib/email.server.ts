import "server-only";
import * as Sentry from "@sentry/nextjs";
import { SITE } from "./brand";
import { newOrderAlertEmail, orderConfirmationEmail, refundAlertEmail, welcomeEmail, type Email, type RefundReason } from "./emails";
import { isLocale, type Locale } from "./i18n";
import { getOrderView } from "./orders.server";
import { serviceClient } from "./supabase/server";

// Resend over its HTTP API (no SDK). RESEND_API_KEY unset = emails are skipped, which is fine locally.
// EMAIL_FROM defaults to Resend's test sender, which only delivers to the Resend account's own address;
// switch it to orders@<domain> once the domain is verified in Resend (LAUNCH.md).
const FROM = process.env.EMAIL_FROM || "INDYUG <onboarding@resend.dev>";

/** Sends one email. Never throws: a failed email must not fail an order. Returns whether Resend accepted it. */
export async function sendEmail(to: string, mail: Email, idempotencyKey: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email] RESEND_API_KEY not set; skipped "${mail.subject}"`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ from: FROM, to: [to], subject: mail.subject, html: mail.html, text: mail.text, reply_to: process.env.EMAIL_REPLY_TO || undefined }),
    });
    if (res.ok) return true;
    throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  } catch (e) {
    console.error("[email] send failed", e);
    Sentry.captureException(e, { tags: { area: "email" } }); // beforeSend scrubs addresses and phones
    return false;
  }
}

/**
 * Confirmation to the customer (if they gave an email) and an alert to ORDER_ALERT_EMAIL (if set), once per order.
 * Call when a COD order is created or an online payment is recorded as placed. The claim on confirmation_sent_at
 * makes the webhook and the checkout callback safe to both call it; on failure it is released for a retry.
 */
export async function sendOrderEmails(orderId: string): Promise<void> {
  const db = serviceClient();
  if (!db) return;
  const { data: claimed } = await db
    .from("orders")
    .update({ confirmation_sent_at: new Date().toISOString() })
    .eq("id", orderId)
    .is("confirmation_sent_at", null)
    .select("email, lang")
    .maybeSingle();
  if (!claimed) return; // already sent, or no such order

  const order = await getOrderView(orderId);
  if (!order) return;
  const site = SITE.url;
  const jobs: Promise<boolean>[] = [];
  if (claimed.email) jobs.push(sendEmail(claimed.email, orderConfirmationEmail(order, isLocale(claimed.lang) ? claimed.lang : "en", site), `order-confirmation/${orderId}`));
  const alert = process.env.ORDER_ALERT_EMAIL;
  if (alert) jobs.push(sendEmail(alert, newOrderAlertEmail(order, site), `order-alert/${orderId}`));
  const sent = await Promise.all(jobs);
  if (claimed.email && !sent[0]) await db.from("orders").update({ confirmation_sent_at: null }).eq("id", orderId);
}

/**
 * Money taken that must go back (payment on a cancelled order, a second payment, a wrong amount). The order event
 * is already written by record_payment; this tells the team now. One email per payment (idempotency key), and a
 * Sentry message so it is seen even before ORDER_ALERT_EMAIL is set.
 */
export async function sendRefundAlert(orderId: string, payment: { id: string; amountPaise: number }, reason: RefundReason): Promise<void> {
  Sentry.captureMessage(`Refund needed (${reason})`, { level: "warning", tags: { area: "payments", reason }, extra: { orderId, paymentId: payment.id } });
  const alert = process.env.ORDER_ALERT_EMAIL;
  if (!alert) return;
  const order = await getOrderView(orderId);
  if (!order) return;
  await sendEmail(alert, refundAlertEmail(order, payment, reason, SITE.url), `refund-alert/${payment.id}`);
}

/** Welcome on the first sign-in only: welcomed_at is claimed once (existing accounts were marked welcomed). */
export async function sendWelcomeEmail(userId: string, to: string | undefined, lang: Locale): Promise<void> {
  const db = serviceClient();
  if (!db || !to) return; // no email (an older phone-only account): nothing to send
  const { data: claimed } = await db
    .from("profiles")
    .update({ welcomed_at: new Date().toISOString() })
    .eq("id", userId)
    .is("welcomed_at", null)
    .select("full_name")
    .maybeSingle();
  if (!claimed) return;
  await sendEmail(to, welcomeEmail(claimed.full_name, lang, SITE.url), `welcome/${userId}`);
}
