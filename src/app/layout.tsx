import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CartDrawer } from "@/components/store/CartDrawer";
import { CartProvider } from "@/components/store/CartProvider";
import { INDEXABLE, SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Cold Pressed Oils in L.B. Nagar, Hyderabad | INDYUG", template: "%s | INDYUG" },
  description:
    "10 cold pressed oils from our L.B. Nagar unit, each with its pressing date: groundnut, sesame, safflower & more. 50 ml–15 L. Own delivery, COD & UPI.",
  icons: { icon: "/brand/favicon.svg" },
  robots: INDEXABLE ? undefined : { index: false, follow: false },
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

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { products, zones, bundles, settings } = await getCatalog();
  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        <CartProvider catalog={{ products, zones, bundles, settings }}>
          <Header />
          <main id="main">{children}</main>
          <Footer products={products} />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
