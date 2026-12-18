// Date display, always in India time.
import type { Locale } from "./i18n";
const dateFmt = {
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
  te: new Intl.DateTimeFormat("te-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
};

/** "26 Oct 2026" (or "26 అక్టో, 2026" in Telugu) from an ISO date (yyyy-mm-dd) or timestamp. */
export function fmtDate(iso: string, lang: Locale = "en"): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00+05:30`) : new Date(iso);
  return dateFmt[lang].format(d);
}

/** A pressing date is shown on the site only while it is recent (on or after `cutoff`, from freshPressingCutoff());
 * an old date reads as stale stock. Log new batches in Admin. */
export function isRecentPressing(iso: string | undefined, cutoff: string): boolean {
  return !!iso && iso.slice(0, 10) >= cutoff;
}

export const waLink = (number: string, text?: string) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/**
 * A path on this site, never another one. Browsers drop tabs and newlines from URLs and treat "\\" like "/", so
 * "/\t/evil.com" and "/\\evil.com" both become "//evil.com"; those are refused, and the path must resolve to this origin.
 */
export function isSitePath(p: string | null | undefined): p is string {
  if (!p || !p.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(p)) return false;
  try {
    return new URL(p, "https://site.invalid").origin === "https://site.invalid";
  } catch {
    return false;
  }
}

/** Only same-site paths are allowed as a post-login destination (no "//evil.com" or "https://…"). */
export function safeNext(next: string | null | undefined, fallback = "/account"): string {
  return isSitePath(next) ? next : fallback;
}
