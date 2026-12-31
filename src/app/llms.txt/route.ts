import { getPosts } from "@/lib/blog";
import { SITE } from "@/lib/brand";
import { getCatalog } from "@/lib/catalog";
import { AREA_PAGES, INDEXED_AREAS } from "@/lib/content";
import { localize } from "@/lib/i18n";
import { abs } from "@/lib/seo";
import { PACK_SIZES } from "@/lib/sizes";

// /llms.txt: a plain-text map of the site for AI answer engines (llmstxt.org format), built from the same
// catalog and posts as the pages, so it never drifts from them.
export async function GET() {
  const [{ products }, posts, postsTe] = await Promise.all([getCatalog(), getPosts("en"), getPosts("te")]);
  const telugu = postsTe.filter((p) => p.translated);
  const live = products.filter((p) => p.variants.length);
  const soon = products.filter((p) => !p.variants.length);
  const packs = (p: (typeof products)[number]) => p.variants.map((v) => PACK_SIZES[v.size].label).join(", ");
  const lines = [
    "# INDYUG",
    "",
    `> INDYUG (${SITE.legal}) makes slow cold pressed cooking oils at its unit in Bairamalguda, L.B. Nagar, Hyderabad, Telangana: pressed slowly from a single seed, with no solvent, no bleaching and no deodorising. Every pack carries its pressing date. Guided by the Agri-Business Incubation unit of ICAR-Indian Institute of Oilseeds Research (ICAR-IIOR), Hyderabad. FSSAI licence ${SITE.fssai}. Phone and WhatsApp ${SITE.phone}. Delivery by INDYUG's own team across Hyderabad; COD and UPI.`,
    "",
    "Pages are in English and Telugu (Telugu under /te). Prices and stock change: the shop and oil pages are the current source.",
    "",
    "## Oils",
    ...live.map((p) => `- [${p.name} (${p.nameTe})](${abs(`/oils/${p.slug}`)}): ${p.blurb} Packs: ${packs(p)}.`),
    ...(soon.length ? ["", "Coming soon: " + soon.map((p) => p.name).join(", ") + "."] : []),
    "",
    "## Buy and visit",
    `- [Shop](${abs("/shop")}): all oils by pack size, with price per litre`,
    `- [Cold pressed oil (ganuga nune) in L.B. Nagar](${abs("/cold-pressed-oil-lb-nagar")}): the unit, how to reach it, delivery`,
    ...AREA_PAGES.filter((a) => INDEXED_AREAS.has(a.slug) && a.slug !== "cold-pressed-oil-lb-nagar").map((a) => `- [Cold pressed oil in ${a.area}](${abs(`/${a.slug}`)})`),
    `- [Bulk orders](${abs("/bulk-orders")}): 5 L and 15 L packs for restaurants, caterers and sweet shops; white label`,
    `- [How it's made](${abs("/how-its-made")})`,
    `- [Our story](${abs("/our-story")})`,
    `- [Batch trace](${abs("/trace")}): look up when a batch was pressed`,
    `- [FAQ](${abs("/faq")})`,
    `- [Contact](${abs("/contact")})`,
    "",
    "## Blog",
    ...posts.map((p) => `- [${p.title}](${abs(`/blog/${p.slug}`)}): ${p.summary}`),
    ...(telugu.length ? ["", "## Blog in Telugu (తెలుగు)", ...telugu.map((p) => `- [${p.title}](${abs(localize(`/blog/${p.slug}`, "te"))}): ${p.summary}`)] : []),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
