import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPosts } from "@/lib/blog";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, INDEXED_AREAS } from "@/lib/content";
import { localize } from "@/lib/i18n";
import { abs } from "@/lib/seo";

const CONTENT_UPDATED = "2026-12-06"; // bump when page copy changes
// Area pages whose copy changed after CONTENT_UPDATED, so search engines see the real date and come back.
const AREA_UPDATED: Record<string, string> = { "cold-pressed-oil-hyderabad": "2026-12-31", "cold-pressed-oil-lb-nagar": "2026-12-31" };

const newest = (...dates: (string | undefined)[]) => dates.filter((d): d is string => Boolean(d)).sort().at(-1) ?? CONTENT_UPDATED;

// Every page in English and Telugu, each listing both versions (and English as x-default) as alternates.
// Left out: pages that are noindex (checkout, order, account, login, area pages without their own copy (INDEXED_AREAS)),
// Telugu URLs of blog posts that have no Telugu text yet, and oils with every pack switched off.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built on request, not at build time: Vercel serves a prerendered sitemap as a fixed file that no revalidation
  // reaches, so scheduled posts stayed out of it until the next deploy. The posts and catalog below are still cached.
  await connection();
  const [{ products, batches }, posts, postsTe] = await Promise.all([getCatalog(), getPosts("en"), getPosts("te")]);
  const translated = new Set(postsTe.filter((p) => p.translated).map((p) => p.slug));
  const pressed = (slug?: string) =>
    batches
      .filter((b) => !slug || b.slug === slug)
      .map((b) => b.pressedOn)
      .sort()
      .at(-1);

  const page = (path: string, priority: number, lastModified = CONTENT_UPDATED, telugu = true): MetadataRoute.Sitemap => {
    if (!telugu) return [{ url: abs(path), lastModified, priority, alternates: { languages: { "en-IN": abs(path), "x-default": abs(path) } } }];
    const alternates = { languages: { "en-IN": abs(path), "te-IN": abs(localize(path, "te")), "x-default": abs(path) } };
    return [
      { url: abs(path), lastModified, priority, alternates },
      { url: abs(localize(path, "te")), lastModified, priority: Math.round(priority * 0.8 * 10) / 10, alternates },
    ];
  };

  return [
    ...page("/", 1, newest(pressed(), CONTENT_UPDATED)),
    ...page("/shop", 0.9, newest(pressed(), CONTENT_UPDATED)),
    ...products.filter((p) => p.variants.length).flatMap((p) => page(`/oils/${p.slug}`, 0.9, newest(pressed(p.slug), CONTENT_UPDATED))),
    ...AREA_PAGES.filter((a) => INDEXED_AREAS.has(a.slug)).flatMap((a) => page(`/${a.slug}`, 0.7, AREA_UPDATED[a.slug])),
    ...page("/how-its-made", 0.6),
    ...page("/our-story", 0.6),
    ...page("/guide", 0.6),
    ...page("/blog", 0.6, newest(...posts.map((p) => p.updatedAt.slice(0, 10)))),
    ...posts.flatMap((p) => page(`/blog/${p.slug}`, 0.5, p.updatedAt.slice(0, 10), translated.has(p.slug))),
    ...page("/bulk-orders", 0.6),
    ...page("/grow-with-indyug", 0.5),
    ...page("/contact", 0.5),
    ...page("/faq", 0.5),
    ...page("/trace", 0.4, newest(pressed(), CONTENT_UPDATED)),
    ...page("/policies", 0.2),
  ];
}
