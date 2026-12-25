// Page metadata and JSON-LD builders. JSON-LD is rendered with <JsonLd>.
import type { Metadata } from "next";
import { SITE } from "./brand";
import { MAPS_URL, SITE_EXTRA, YOUTUBE_URL, type Faq } from "./content";
import { alternates, LANG_TAG, localize, type Locale } from "./i18n";
import { packImage } from "./images";
import { deliveryIsFree } from "./pricing";
import { PACK_SIZES } from "./sizes";
import type { Product, StoreSettings, Zone } from "./types";

export const abs = (path: string) => new URL(path, SITE.url).toString();

/** The default share image (WhatsApp, Facebook, X): the five 1 L bottles, 1200×630. */
export const OG_IMAGE = { url: "/img/og-lineup.jpg", width: 1200, height: 630, alt: "INDYUG cold pressed oil bottles" };
const OG_LOCALE: Record<Locale, string> = { en: "en_IN", te: "te_IN" };

/**
 * Canonical, hreflang and a complete Open Graph block for a store page. Next.js replaces (not merges) a page's
 * openGraph with the layout's, so every page spreads this instead of setting openGraph on its own.
 */
export function pageMeta(path: string, lang: Locale, og: NonNullable<Metadata["openGraph"]> = {}): Pick<Metadata, "alternates" | "openGraph"> {
  return {
    alternates: alternates(path, lang),
    openGraph: {
      type: "website",
      siteName: SITE.name,
      url: localize(path, lang),
      locale: OG_LOCALE[lang],
      alternateLocale: [OG_LOCALE[lang === "en" ? "te" : "en"]],
      images: [OG_IMAGE],
      ...og,
    } as Metadata["openGraph"],
  };
}

export function localBusinessLd(zones: Zone[], lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": ["Store", "LocalBusiness"],
    "@id": abs("/#store"),
    name: SITE.name,
    legalName: SITE.legal,
    url: abs(localize("/", lang)),
    telephone: SITE.phoneE164,
    contactPoint: [
      { "@type": "ContactPoint", telephone: SITE.phoneE164, contactType: "customer service", areaServed: "IN", availableLanguage: ["en", "te"] },
      { "@type": "ContactPoint", telephone: `+91${SITE_EXTRA.phone2.replace(/\s/g, "")}`, contactType: "customer service", areaServed: "IN" },
    ],
    image: abs("/img/lineup_5_bottles_1L.jpg"),
    logo: abs("/brand/indyug-logo.png"),
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Door No. 7-52/S, Road No. 2, Doctors Colony, Bairamalguda, L.B. Nagar", // as on the Google Business Profile (18 Dec 2026)
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      postalCode: "500079",
      addressCountry: "IN",
    },
    // Approximate pin for Bairamalguda (same point as the delivery map). CONFIRM against the Google Business Profile
    // pin, and update with the address when the unit moves.
    geo: { "@type": "GeoCoordinates", latitude: 17.3395, longitude: 78.5415 },
    hasMap: MAPS_URL,
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:30", closes: "20:30" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "09:30", closes: "13:30" },
    ], // CONFIRM from Google listing: SITE_EXTRA.hours
    areaServed: zones.map((z) => ({
      "@type": "Place",
      name: z.area,
      address: { "@type": "PostalAddress", postalCode: z.pincode, addressLocality: "Hyderabad", addressCountry: "IN" },
    })),
 // No aggregateRating: Google's rules forbid marking up ratings copied from Google Maps or written about yourself.
    sameAs: [SITE.instagram, SITE.facebook, YOUTUBE_URL],
    foundingDate: SITE_EXTRA.founded,
    paymentAccepted: "Cash, UPI",
    currenciesAccepted: "INR",
  };
}

// Delivery days per zone → days in transit for Google's shipping markup.
const transitDays = (days: string): [number, number] => (/daily/i.test(days) ? [0, 1] : /next day/i.test(days) ? [1, 1] : [1, 3]);

/**
 * What one pack costs to deliver, grouped by fee and delivery time, limited to the pincodes we serve. A pack that
 * qualifies for free delivery on its own (price or volume) ships free everywhere, same rule as pricing.ts.
 */
function shippingFor(pricePaise: number, litres: number, zones: Zone[], settings: StoreSettings) {
  const free = deliveryIsFree(pricePaise, Math.round(litres * 1000), settings);
  const groups = new Map<string, { fee: number; transit: [number, number]; pins: string[] }>();
  for (const z of zones) {
    const fee = free ? 0 : z.feePaise;
    const transit = transitDays(z.days);
    const key = `${fee}|${transit.join("-")}`;
    if (!groups.has(key)) groups.set(key, { fee, transit, pins: [] });
    groups.get(key)!.pins.push(z.pincode);
  }
  return [...groups.values()].map((g) => ({
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: (g.fee / 100).toFixed(2), currency: "INR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN", postalCode: g.pins },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: g.transit[0], maxValue: g.transit[1], unitCode: "DAY" },
    },
  }));
}

/** Matches the policies page: damaged, leaking or wrong bottles replaced if reported within 48 hours. */
const returnPolicy = () => ({
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 2,
  itemCondition: "https://schema.org/DamagedCondition",
  returnFees: "https://schema.org/FreeReturn",
  refundType: "https://schema.org/ExchangeRefund",
  merchantReturnLink: abs("/policies#returns"),
});

/** `p` and `url` already in the page language (getCatalog(lang), localize()). */
export function productLd(p: Product, url: string, lang: Locale, delivery: { zones: Zone[]; settings: StoreSettings }) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: lang === "te" ? `INDYUG ${p.nameTe} (${p.name})` : `INDYUG ${p.name}`,
    description: p.blurb,
    brand: { "@type": "Brand", name: "INDYUG" },
    image: p.variants.map((v) => abs(packImage(p, v.size))).filter((x, i, a) => a.indexOf(x) === i),
    url: abs(url),
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      name: `${p.name} ${PACK_SIZES[v.size].label}`,
      sku: `${p.slug}-${v.size}`,
      price: (v.pricePaise / 100).toFixed(2),
      priceCurrency: "INR",
      availability: v.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      url: abs(url),
      seller: { "@id": abs("/#store") },
      shippingDetails: shippingFor(v.pricePaise, PACK_SIZES[v.size].litres, delivery.zones, delivery.settings),
      hasMerchantReturnPolicy: returnPolicy(),
    })),
  };
}

export function faqLd(faqs: Faq[], lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: LANG_TAG[lang],
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbLd(items: { name: string; href?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, ...(it.href ? { item: abs(it.href) } : {}) })),
  };
}

/** BlogPosting for a post (Article's more specific type), with the cover as its image when it has one. */
export function articleLd(a: { title: string; summary: string; publishedAt: string; updatedAt: string; cover: string | null }, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.title,
    description: a.summary,
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    image: a.cover ? [abs(a.cover)] : [abs("/img/lineup_5_bottles_1L.jpg")],
    author: { "@type": "Organization", "@id": abs("/#org"), name: SITE.name, url: abs("/") },
    publisher: { "@type": "Organization", "@id": abs("/#org"), name: SITE.name, url: abs("/"), logo: abs("/brand/indyug-logo.png") },
    mainEntityOfPage: abs(url),
    isPartOf: { "@id": abs("/blog") + "#blog" },
    about: { "@type": "Thing", name: "Cold pressed oil" },
  };
}

/** The brand as an entity (who makes the oil, where, since when), so search and answer engines tie INDYUG pages together. */
export function organizationLd(lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": abs("/#org"),
    name: "INDYUG",
    alternateName: [SITE.name, "Indyug Oils"],
    legalName: SITE.legal,
    url: abs("/"),
    logo: abs("/brand/indyug-logo.png"),
    slogan: SITE.tagline,
    description:
      "INDYUG makes slow cold pressed cooking oils (groundnut, coconut, safflower, sesame and more) and slow pressed mustard oil at its unit in L.B. Nagar, Hyderabad. Guided by the Agri-Business Incubation unit of ICAR-Indian Institute of Oilseeds Research, Hyderabad.",
    foundingDate: SITE_EXTRA.founded,
    founder: { "@type": "Person", name: "Yelgoe Satish Kumar" },
    address: { "@type": "PostalAddress", streetAddress: "Door No. 7-52/S, Road No. 2, Doctors Colony, Bairamalguda, L.B. Nagar", addressLocality: "Hyderabad", addressRegion: "Telangana", postalCode: "500079", addressCountry: "IN" },
    knowsAbout: ["Cold pressed oil", "Ganuga nune", "Groundnut oil", "Sesame oil", "Coconut oil", "Mustard oil", "Safflower oil"],
    inLanguage: LANG_TAG[lang],
    sameAs: [SITE.instagram, SITE.facebook, YOUTUBE_URL],
  };
}

export function websiteLd(lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": abs("/#website"),
    name: "INDYUG",
    url: abs(localize("/", lang)),
    inLanguage: LANG_TAG[lang],
    publisher: { "@id": abs("/#org") },
  };
}

/** The blog index: a Blog with its posts, newest first (already in the page language). */
export function blogLd(posts: { slug: string; title: string; summary: string; publishedAt: string; updatedAt: string }[], lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": abs(localize("/blog", lang)) + "#blog",
    name: lang === "te" ? "INDYUG బ్లాగ్" : "INDYUG blog: cold pressed oil, cooking and pressing",
    url: abs(localize("/blog", lang)),
    inLanguage: LANG_TAG[lang],
    publisher: { "@id": abs("/#org") },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.summary,
      url: abs(localize(`/blog/${p.slug}`, lang)),
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
    })),
  };
}
