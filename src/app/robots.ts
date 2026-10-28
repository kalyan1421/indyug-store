import type { MetadataRoute } from "next";
import { INDEXABLE } from "@/lib/brand";
import { abs } from "@/lib/seo";

// Until launch (SITE_INDEXABLE=true) the whole site stays out of search, so sample prices never get indexed.
export default function robots(): MetadataRoute.Robots {
  if (!INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/order", "/account", "/admin", "/api", "/design-system"] },
    sitemap: abs("/sitemap.xml"),
    host: abs("/"),
  };
}
