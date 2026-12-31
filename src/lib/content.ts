// Editorial content: FAQs, area pages, guide articles, navigation.
// FAQs and areas come from v2 data.py via scripts/seed_from_v2.py.
import data from "@/data/content.json";
import type { OilUse } from "./types";

export type Faq = { q: string; a: string };
export type AreaSection = { h?: string; p: string[] };
/** `sections` and `faqs` are the page's own copy. Telugu copy lives in src/i18n/areas.ts; a page without it falls back to intro + note. */
export type AreaPage = {
  slug: string;
  area: string;
  pins: string;
  km: string;
  intro: string;
  note: string;
  hub?: boolean;
  /** The city-wide page (/cold-pressed-oil-hyderabad): its own title, description and eyebrow, top-level crumbs. */
  city?: boolean;
  metaTitle?: string;
  metaDesc?: string;
  eyebrow?: string;
  sections?: AreaSection[];
  faqs?: Faq[];
};

export const FAQS: Faq[] = data.faqs;
export const AREA_PAGES: AreaPage[] = data.areaPages;
/**
 * Area pages search engines may index. The non-hub pages shared ~94% of their text (review, 4 Nov 2026), which
 * reads as doorway pages, so a page stays out of search until it has its own copy: its own sections and FAQs
 * (delivery days, landmarks, who orders there). Pages with that copy (6 Dec 2026) join the sitemap too.
 */
export const INDEXED_AREAS = new Set<string>(AREA_PAGES.filter((a) => a.hub || (a.sections?.length && a.faqs?.length)).map((a) => a.slug));
export const GOOGLE = data.google; // public listing, 28 Oct 2026
export const SITE_EXTRA = data.site;

export const USE_LABEL: Record<OilUse, string> = {
  cooking: "Cooking",
  both: "Cooking & care",
  specialty: "Specialty",
  care: "Personal care",
  other: "",
};

export const MAIN_NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/how-its-made", label: "How it's made" },
  { href: "/our-story", label: "Our story" },
  { href: "/bulk-orders", label: "Bulk" },
];

export const SHEET_NAV = [
  { href: "/shop", label: "Shop oils" },
  { href: "/how-its-made", label: "How it's made" },
  { href: "/our-story", label: "Our story" },
  { href: "/guide", label: "Oil guide" },
  { href: "/bulk-orders", label: "Bulk" },
  { href: "/grow-with-indyug", label: "Franchise" },
  { href: "/contact", label: "Contact" },
  { href: "/trace", label: "Trace a batch" },
  { href: "/faq", label: "FAQ" },
];

/** Satish's monthly rotation (from his reel): one oil a month, then the next seed. */
export const ROTATION = [
  { month: "Month 1", slug: "groundnut-oil" },
  { month: "Month 2", slug: "safflower-oil" },
  { month: "Month 3", slug: "sesame-oil" },
  { month: "Month 4", slug: "mustard-oil" },
];

/** The five everyday oils in the home hero, with a one-line use each. Each has its own scene in public/hero/oils. */
// Hero order (Kalyan, 5 Dec 2026): Groundnut, Coconut, Mustard, Safflower, Sesame.
export const HERO_STORY: { slug: string; use: string }[] = [
  { slug: "groundnut-oil", use: "Everyday tadka, curries and frying" },
  { slug: "coconut-oil", use: "Coastal curries, sweets and hair oiling" },
  { slug: "mustard-oil", use: "Pickles and fish curry, sharp and pungent" },
  { slug: "safflower-oil", use: "Light daily cooking that lets the spices lead" },
  { slug: "sesame-oil", use: "Pickles, podis and the Karthika deepam" },
];

export type Article = { slug: string; title: string; summary: string; paragraphs: string[]; published: string };

export const ARTICLES: Article[] = [
  {
    slug: "what-is-cold-pressed",
    title: "What does cold pressed really mean?",
    summary: "Cold pressed oil is pressed from the seed without added heat or solvent, staying below about 50 °C.",
    published: "2026-11-01",
    paragraphs: [
      "Cold pressed means the oil is squeezed out of the seed mechanically, with no added heat and no solvent. The press creates some friction, so the seed warms a little, but a slow press keeps it below about 50 °C.",
      "Wood pressed is a kind of cold pressing. The ganuga, or ghani, is a wooden mortar and pestle that turns slowly. A steel expeller can also cold press if it is run slowly and kept cool.",
      "Refined oil starts the same way, but the leftover cake is soaked in a solvent to pull out the last of the oil. The oil is then bleached and deodorised at high heat. It keeps longer on a shelf and has almost no smell.",
      "Cold pressed oil keeps the colour and smell of its seed. It costs more because a slow press gets less oil out of every kilo of seed.",
    ],
  },
  {
    slug: "rotate-the-seed",
    title: "Rotate the seed: why one oil isn't enough",
    summary: "Switch to a different oil each month instead of using one forever, so your kitchen gets different fats and flavours.",
    published: "2026-11-01",
    paragraphs: [
      "Every seed gives a different mix of fats. Groundnut and sesame oil are rich in monounsaturated and polyunsaturated fats in different proportions; mustard oil brings its own; coconut oil is mostly saturated.",
      "Satish's advice is simple: rotate the seed, not the brand. Use one oil for a month, then switch to another seed. A simple plan: groundnut in the first month, safflower in the second, sesame in the third, mustard in the fourth.",
      "Rotating also keeps food interesting. Pickles taste different in sesame oil; fish curry wants mustard; everyday tadka is happiest in groundnut.",
      "Smaller packs make this easy. Try 500 ml of a new oil before you commit to a 5 L tin.",
    ],
  },
  {
    slug: "which-oil-for-deepam",
    title: "Which oil for the Karthika deepam?",
    summary: "Sesame oil is the traditional choice for deepam lamps; it burns steadily with little smoke.",
    published: "2026-11-01",
    paragraphs: [
      "Karthika masam is when many Telugu families light a deepam every evening. Sesame oil (nuvvula nune) is the traditional choice. It burns steadily and gives a clear flame.",
      "Use a cotton wick and fill the lamp about two-thirds. A 500 ml bottle lights a small diya every evening for about two weeks; for the full month, a 1 L bottle is enough for most homes.",
      "For Karthika Pournami, many families light 365 wicks. Plan for 300 to 500 ml for that night alone.",
      "Keep cooking oil and lamp oil separate, and store both away from heat.",
    ],
  },
];

/** YouTube channel (from the brand YouTube notes). */
export const YOUTUBE_URL = "https://www.youtube.com/@Indyugoils";

export const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=INDYUG+Cold+Pressed+Oils+Bairamalguda";
