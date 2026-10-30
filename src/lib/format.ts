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

export const waLink = (number: string, text?: string) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Only same-site paths are allowed as a post-login destination (no "//evil.com" or "https://…"). */
export function safeNext(next: string | null | undefined, fallback = "/account"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
