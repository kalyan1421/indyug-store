import { Alegreya_Sans, Anek_Telugu } from "next/font/google";

// Self-hosted at build time by next/font: no request to Google from the browser.
// Each font exposes a CSS variable that tokens.css maps to --display, --body, --telugu.
// Headings and body share Alegreya Sans, so --display and --body both point at --font-body.

export const body = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-body",
  display: "swap",
});

export const telugu = Anek_Telugu({
  subsets: ["telugu", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-telugu",
  display: "swap",
  preload: false, // only Telugu pages need it
});

export const fontVariables = [body, telugu].map((f) => f.variable).join(" ");
