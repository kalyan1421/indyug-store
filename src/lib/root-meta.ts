import type { Metadata, Viewport } from "next";
import { INDEXABLE, SITE } from "./brand";
import { OG_IMAGE } from "./seo";

// Shared by the two root layouts: the store (app/[lang]/layout.tsx, <html lang> per language) and the admin
// (app/admin/layout.tsx). Pages add their own title, description, canonical and Open Graph through seo.ts.

export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Cold Pressed Oils in L.B. Nagar, Hyderabad | INDYUG", template: "%s | INDYUG" },
  description:
    "10 cold pressed oils from our L.B. Nagar unit, each with its pressing date: groundnut, sesame, safflower & more. 500 ml–15 L. Own delivery, COD & UPI.",
  icons: { icon: "/brand/favicon.svg" },
  robots: INDEXABLE ? undefined : { index: false, follow: false },
  // Search Console / Bing Webmaster ownership (HTML tag method). Set the codes in Vercel at launch.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_IN", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image" },
};

export const rootViewport: Viewport = {
  themeColor: "#261b13",
  viewportFit: "cover",
};
