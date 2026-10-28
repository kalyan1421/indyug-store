import { Anek_Telugu, Bricolage_Grotesque, DM_Mono, Figtree } from "next/font/google";

// Self-hosted at build time by next/font: no request to Google from the browser.
// Each font exposes a CSS variable that tokens.css maps to --display, --body, --telugu, --mono.

export const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const body = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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

export const mono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const fontVariables = [display, body, telugu, mono].map((f) => f.variable).join(" ");
