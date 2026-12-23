// Google Analytics 4, only after the shopper says yes (DPDP Act 2023: consent before personal data).
// Nothing loads and no cookies are set until consent; ad signals stay denied even then.
// Events follow GA4's recommended e-commerce names so the standard reports work.

import { PACK_SIZES } from "./sizes";
import type { PackSize } from "./types";

export const GA_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";
const KEY = "indyug_consent"; // "granted" | "denied"

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export type Consent = "granted" | "denied" | null;
const listeners = new Set<() => void>();

export function readConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return "denied"; // storage blocked: don't ask on every page, don't track
  }
}

export function subscribeConsent(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setConsent(v: "granted" | "denied") {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* blocked */
  }
  if (v === "granted") loadGa();
  else window.gtag?.("consent", "update", { analytics_storage: "denied" });
  listeners.forEach((l) => l());
}

/** Forget the choice so the banner asks again ("Cookie settings" in the footer). */
export function resetConsent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* blocked */
  }
  listeners.forEach((l) => l());
}

let loaded = false;
let lastPage = "";
export function loadGa() {
  if (loaded || !GA_ID || typeof window === "undefined") return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js reads the arguments object, not an array
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  // Page views are sent by trackPageView with a cleaned URL: an order link (/order/<id>) opens that customer's
  // name, phone and address, so it must never reach Google. These go in "set" BEFORE "js": the Google tag
  // configures itself on "js" and ignores our config, sending its own page view with the raw URL and referrer.
  // GA4 admin: keep Enhanced measurement off, its scroll/click/form events send raw URLs whatever we set here.
  window.gtag("set", { send_page_view: false, page_location: cleanUrl(location.href), page_referrer: cleanUrl(document.referrer) });
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false, send_page_view: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.append(s);
}

/** The URL as Google may see it: order ids and sign-in codes removed. */
export function cleanUrl(href: string): string {
  try {
    const u = new URL(href);
    u.pathname = u.pathname.replace(/^(\/te)?\/order\/[^/]+/, "$1/order/");
    for (const k of ["code", "token", "next"]) u.searchParams.delete(k);
    u.hash = "";
    return u.toString();
  } catch {
    return "";
  }
}

/** Send an event if analytics is on and allowed; otherwise do nothing. Never pass names, phones or addresses. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (!GA_ID || readConsent() !== "granted") return;
  loadGa();
  window.gtag?.("event", event, { page_location: cleanUrl(location.href), ...params });
}

/** One page view per route, with the cleaned URL (see loadGa). */
export function trackPageView() {
  if (!GA_ID || readConsent() !== "granted") return;
  loadGa();
  const page = cleanUrl(location.href);
  // moving between pages: Google's own events (time on page) must use the new cleaned URL too
  if (lastPage && lastPage !== page) window.gtag?.("set", { page_location: page, page_referrer: lastPage });
  lastPage = page;
  track("page_view", { page_title: document.title });
}

export type GaItem = { item_id: string; item_name: string; item_variant: string; price: number; quantity: number; item_brand: "INDYUG" };

export function gaItem(slug: string, name: string, size: PackSize, unitPaise: number, qty = 1): GaItem {
  return { item_id: `${slug}-${size}`, item_name: name, item_variant: PACK_SIZES[size].label, price: unitPaise / 100, quantity: qty, item_brand: "INDYUG" };
}

export const rupees = (paise: number) => Math.round(paise) / 100;
