import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, ARTICLES } from "@/lib/content";
import { abs } from "@/lib/seo";

const CONTENT_UPDATED = "2026-10-28"; // bump when page copy changes

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, batches } = await getCatalog();
  const pressed = (slug?: string) =>
    batches
      .filter((b) => !slug || b.slug === slug)
      .map((b) => b.pressedOn)
      .sort()
      .at(-1) ?? CONTENT_UPDATED;

  const page = (path: string, priority: number, lastModified = CONTENT_UPDATED): MetadataRoute.Sitemap[number] => ({
    url: abs(path),
    lastModified,
    priority,
  });

  return [
    { ...page("/", 1, pressed()), alternates: { languages: { "en-IN": abs("/"), "te-IN": abs("/te") } } },
    page("/shop", 0.9, pressed()),
    ...products.map((p) => page(`/oils/${p.slug}`, 0.9, pressed(p.slug))),
    ...AREA_PAGES.map((a) => page(`/${a.slug}`, 0.7)),
    page("/how-its-made", 0.6),
    page("/our-story", 0.6),
    page("/guide", 0.6),
    ...ARTICLES.map((a) => page(`/guide/${a.slug}`, 0.5, a.published)),
    page("/bulk-orders", 0.6),
    page("/grow-with-indyug", 0.5),
    page("/contact", 0.5),
    page("/faq", 0.5),
    page("/trace", 0.4, pressed()),
    page("/policies", 0.2),
    page("/te", 0.6),
  ];
}
