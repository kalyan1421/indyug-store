// Brand constants. Business facts marked CONFIRM are pending from Satish (see PLAN.md).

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
