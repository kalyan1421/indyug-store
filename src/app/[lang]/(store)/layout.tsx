import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Splash } from "@/components/layout/Splash";
import { SPLASH_GATE } from "@/components/layout/splash-gate";
import { CartDrawer } from "@/components/store/CartDrawer";
import { CartProvider } from "@/components/store/CartProvider";
import { FloatingBasket } from "@/components/store/FloatingBasket";
import Link from "next/link";
import { Suspense } from "react";
import { Analytics } from "@/components/Analytics";
import { Motion } from "@/components/Motion";
import { getCatalog } from "@/lib/catalog";
import { localize, type Locale } from "@/lib/i18n";

// Storefront chrome: header, basket, footer, in the page's language. The admin (/admin) has its own layout.
export default async function StoreLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = (await params).lang as Locale; // checked in app/[lang]/layout.tsx
  const { products, zones, bundles, settings, banners, batches } = await getCatalog(lang);
  const latest = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
  const banner = banners?.[0]; // written in the admin, shown as entered
  return (
    <CartProvider catalog={{ products, zones, bundles, settings }}>
      <script dangerouslySetInnerHTML={{ __html: SPLASH_GATE }} />
      {banner && (
        <div className="announce">
          <div className="wrap">
            {banner.link ? (
              <Link href={localize(banner.link, lang)} style={{ color: "inherit" }}>
                {banner.message}
              </Link>
            ) : (
              <span>{banner.message}</span>
            )}
          </div>
        </div>
      )}
      <Header />
      <main id="main">{children}</main>
      <Footer products={products} latest={latest} lang={lang} />
      <CartDrawer />
      {/* reads the pathname, which is only known at request time */}
      <Suspense fallback={null}>
        <FloatingBasket />
      </Suspense>
      <Analytics />
      <Motion />
      <Splash />
    </CartProvider>
  );
}
