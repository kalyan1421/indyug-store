// Shared Sentry settings for browser, server and edge. Errors only: no session replay, light tracing,
// and customer details (mobiles, emails, addresses, cookies) are scrubbed before anything leaves the app.
import type { ErrorEvent } from "@sentry/nextjs";

const PHONE = /(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g;
const EMAIL = /[^\s@"']+@[^\s@"']+\.[a-z]{2,}/gi;

export function scrub(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[mobile]");
}

function scrubDeep(v: unknown, depth = 0): unknown {
  if (depth > 6) return v;
  if (typeof v === "string") return scrub(v);
  if (Array.isArray(v)) return v.map((x) => scrubDeep(x, depth + 1));
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, /address|landmark|name|phone|email|notes|token|secret|password/i.test(k) ? "[removed]" : scrubDeep(x, depth + 1)]),
    );
  return v;
}

export function beforeSend(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    if (event.request.headers) {
      for (const h of Object.keys(event.request.headers)) if (/cookie|authorization|x-razorpay-signature/i.test(h)) delete event.request.headers[h];
    }
    if (event.request.query_string) event.request.query_string = "[removed]";
  }
  if (event.message) event.message = scrub(event.message);
  for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = scrub(ex.value);
  if (event.extra) event.extra = scrubDeep(event.extra) as typeof event.extra;
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map((b) => ({ ...b, message: b.message ? scrub(b.message) : b.message, data: b.data ? (scrubDeep(b.data) as typeof b.data) : b.data }));
  delete event.user;
  return event;
}

export const sentryOptions = (dsn: string | undefined) => ({
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  sendDefaultPii: false,
  tracesSampleRate: 0.05,
  beforeSend,
});
