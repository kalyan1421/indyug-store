// JSON-LD builders. Rendered with <JsonLd>.
import { SITE } from "./brand";
import { GOOGLE, SITE_EXTRA, type Faq } from "./content";
import { LANG_TAG, localize, type Locale } from "./i18n";
import { PACK_SIZES } from "./sizes";
import type { Product, Zone } from "./types";

export const abs = (path: string) => new URL(path, SITE.url).toString();

export function localBusinessLd(zones: Zone[], lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": ["Store", "LocalBusiness"],
    "@id": abs("/#store"),
    name: SITE.name,
    legalName: SITE.legal,
    url: abs(localize("/", lang)),
    telephone: SITE.phoneE164,
    image: abs("/img/lineup_5_bottles_1L.jpg"),
    logo: abs("/brand/indyug-logo.png"),
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Bairamalguda", // CONFIRM street and PIN
      addressLocality: "L.B. Nagar, Hyderabad",
      addressRegion: "Telangana",
      postalCode: "500079",
      addressCountry: "IN",
    },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:30", closes: "20:30" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "09:30", closes: "13:30" },
    ], // CONFIRM from Google listing: SITE_EXTRA.hours
    areaServed: zones.map((z) => ({
      "@type": "Place",
      name: z.area,
      address: { "@type": "PostalAddress", postalCode: z.pincode, addressLocality: "Hyderabad", addressCountry: "IN" },
    })),
    aggregateRating: { "@type": "AggregateRating", ratingValue: GOOGLE.rating, reviewCount: GOOGLE.count },
    sameAs: [SITE.instagram, SITE.facebook],
    foundingDate: SITE_EXTRA.founded,
    paymentAccepted: "Cash, UPI",
    currenciesAccepted: "INR",
  };
}

/** `p` and `url` already in the page language (getCatalog(lang), localize()). */
export function productLd(p: Product, url: string, lang: Locale = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    inLanguage: LANG_TAG[lang],
    name: `INDYUG ${p.name}`,
    description: p.blurb,
    brand: { "@type": "Brand", name: "INDYUG" },
    image: p.variants.map((v) => abs(v.image ?? `/products/${p.slug}.webp`)).filter((x, i, a) => a.indexOf(x) === i),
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
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN", addressRegion: "Telangana" },
      },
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
    image: a.cover ? [a.cover] : [abs("/img/lineup_5_bottles_1L.jpg")],
    author: { "@type": "Organization", name: "INDYUG" },
    publisher: { "@id": abs("/#store") },
    mainEntityOfPage: abs(url),
  };
}
