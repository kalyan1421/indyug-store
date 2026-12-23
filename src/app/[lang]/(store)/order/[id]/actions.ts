"use server";

import { after } from "next/server";
import { inLang } from "@/i18n/checkout";
import { sendOrderEmails } from "@/lib/email.server";
import { isLocale, type Locale } from "@/lib/i18n";
import { pendingDeps } from "@/lib/orders.server";
import { resumePayment, switchToCod, type PendingResult } from "@/lib/pending-order";
import { LIMITS, withinLimit } from "@/lib/rate-limit";

// For an online order that was saved but not paid. Same access as the order page: anyone with the order link (a random id).

/** Opens the payment for the same order again. */
export async function payOrderAction(orderId: string, lang?: Locale): Promise<PendingResult> {
  return run(lang, () => resumePayment(String(orderId), pendingDeps()));
}

/** Pays at the door instead. The order counts as placed from now on, so the usual emails go out. */
export async function switchToCodAction(orderId: string, lang?: Locale): Promise<PendingResult> {
  const id = String(orderId);
  const r = await run(lang, () => switchToCod(id, pendingDeps()));
  if (r.ok && r.state === "placed") after(() => sendOrderEmails(id)); // once per order; a repeat sends nothing
  return r;
}

async function run(lang: Locale | undefined, fn: () => Promise<PendingResult>): Promise<PendingResult> {
  const l = isLocale(lang) ? lang : "en";
  if (!(await withinLimit("pending", LIMITS.pending))) return { ok: false, message: inLang("Too many tries from this device. Please wait a while, or WhatsApp us.", l) };
  try {
    const r = await fn();
    return r.ok ? r : { ok: false, message: inLang(r.message, l) };
  } catch (e) {
    console.error("pending order failed", e);
    return { ok: false, message: inLang("Something went wrong. Please try again, or WhatsApp us.", l) };
  }
}
