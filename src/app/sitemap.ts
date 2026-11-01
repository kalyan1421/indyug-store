import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, ARTICLES } from "@/lib/content";
import { localize } from "@/lib/i18n";
import { abs } from "@/lib/seo";

const CONTENT_UPDATED = "2026-10-28"; // bump when page copy changes

// Every page in English and Telugu, each listing both versions as alternates.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, batches } = await getCatalog();
  const pressed = (slug?: string) =>
    batches
      .filter((b) => !slug || b.slug === slug)
      .map((b) => b.pressedOn)
      .sort()
      .at(-1) ?? CONTENT_UPDATED;

  const page = (path: string, priority: number, lastModified = CONTENT_UPDATED): MetadataRoute.Sitemap => {
    const alternates = { languages: { "en-IN": abs(path), "te-IN": abs(localize(path, "te")) } };
    return [
      { url: abs(path), lastModified, priority, alternates },
      { url: abs(localize(path, "te")), lastModified, priority: Math.round(priority * 0.8 * 10) / 10, alternates },
    ];
  };

  return [
    ...page("/", 1, pressed()),
    ...page("/shop", 0.9, pressed()),
    ...products.flatMap((p) => page(`/oils/${p.slug}`, 0.9, pressed(p.slug))),
    ...AREA_PAGES.flatMap((a) => page(`/${a.slug}`, 0.7)),
    ...page("/how-its-made", 0.6),
    ...page("/our-story", 0.6),
    ...page("/guide", 0.6),
    ...ARTICLES.flatMap((a) => page(`/guide/${a.slug}`, 0.5, a.published)),
    ...page("/bulk-orders", 0.6),
    ...page("/grow-with-indyug", 0.5),
    ...page("/contact", 0.5),
    ...page("/faq", 0.5),
    ...page("/trace", 0.4, pressed()),
    ...page("/policies", 0.2),
  ];
}
