import type { Metadata, Viewport } from "next";
import { INDEXABLE, SITE } from "@/lib/brand";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Cold Pressed Oils in L.B. Nagar, Hyderabad | INDYUG", template: "%s | INDYUG" },
  description:
    "10 cold pressed oils from our L.B. Nagar unit, each with its pressing date: groundnut, sesame, safflower & more. 50 ml–15 L. Own delivery, COD & UPI.",
  icons: { icon: "/brand/favicon.svg" },
  robots: INDEXABLE ? undefined : { index: false, follow: false },
  // Search Console / Bing Webmaster ownership (HTML tag method). Set the codes in Vercel at launch.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_IN",
    images: [{ url: "/img/lineup_5_bottles_1L.jpg", alt: "INDYUG cold pressed oil bottles" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#261b13",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The store's splash gate adds a class to <html> before hydration
    <html lang="en-IN" className={fontVariables} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
