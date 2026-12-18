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
import { freshPressingCutoff, getCatalog } from "@/lib/catalog";
import { isRecentPressing } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";

// Storefront chrome: header, basket, footer, in the page's language. The admin (/admin) has its own layout.
export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export default async function StoreLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = await langOf(params);
  const { products, zones, bundles, settings, banners, batches } = await getCatalog(lang);
  const newest = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
  const latest = newest && isRecentPressing(newest.pressedOn, await freshPressingCutoff()) ? newest : undefined; // no stale "last pressed" in the footer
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
