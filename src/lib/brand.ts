// Brand constants. Business facts marked CONFIRM are pending from Satish (see PLAN.md).

// A production build without the site address would put http://localhost:3000 into every canonical and sitemap URL.
if (process.env.VERCEL_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be set for production builds (Vercel → Settings → Environment Variables).");
}

export const SITE = {
  name: "INDYUG Cold Pressed Oils",
  legal: "Sri Vyshnavi Enterprises",
  tagline: "100% Desi. 100% Pure.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000", // CONFIRM domain
  phone: "91213 75668",
  phoneE164: "+919121375668",
  whatsapp: "919121375668",
  fssai: "13621015000621",
  address: "Bairamalguda, L.B. Nagar, Hyderabad, Telangana", // CONFIRM street + PIN
  instagram: "https://www.instagram.com/indyugcoldpressedoils/",
  facebook: "https://www.facebook.com/Indyug",
} as const;

/** Search engines may index the site only once this is "true" (set on Vercel at launch). */
export const INDEXABLE = process.env.SITE_INDEXABLE === "true";
