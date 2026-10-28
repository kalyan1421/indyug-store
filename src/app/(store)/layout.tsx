import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CartDrawer } from "@/components/store/CartDrawer";
import { CartProvider } from "@/components/store/CartProvider";
import Link from "next/link";
import { Analytics } from "@/components/Analytics";
import { getCatalog } from "@/lib/catalog";

// Storefront chrome: header, basket, footer. The admin (/admin) has its own layout without these.
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { products, zones, bundles, settings, banners } = await getCatalog();
  const banner = banners?.[0];
  return (
    <CartProvider catalog={{ products, zones, bundles, settings }}>
      {banner && (
        <div className="announce">
          <div className="wrap">
            {banner.link ? (
              <Link href={banner.link} style={{ color: "inherit" }}>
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
      <Footer products={products} />
      <CartDrawer />
      <Analytics />
    </CartProvider>
  );
}
