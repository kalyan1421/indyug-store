import type { MetadataRoute } from "next";
import { INDEXABLE } from "@/lib/brand";
import { abs } from "@/lib/seo";

// Until launch (SITE_INDEXABLE=true) the whole site stays out of search, so sample prices never get indexed.
// After launch, only areas with nothing to read are blocked. Checkout, order, account, login and the design
// system stay crawlable on purpose: they carry a noindex tag, and Google can only obey a tag on a page it may fetch.
export default function robots(): MetadataRoute.Robots {
  if (!INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth", "/monitoring"] },
    sitemap: abs("/sitemap.xml"),
  };
}
