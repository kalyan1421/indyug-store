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

/** Label colour per oil, used to tint its arch frame. Moves to the products table in M1. */
export const OIL_TINTS = [
  { slug: "groundnut-oil", name: "Groundnut", te: "వేరుశెనగ నూనె", tint: "#6f8a3a" },
  { slug: "sesame-oil", name: "Sesame", te: "నువ్వుల నూనె", tint: "#b07a3c" },
  { slug: "safflower-oil", name: "Safflower", te: "కుసుమ నూనె", tint: "#d2702f" },
  { slug: "mustard-oil", name: "Mustard", te: "ఆవ నూనె", tint: "#8f4636" },
  { slug: "coconut-oil", name: "Coconut", te: "కొబ్బరి నూనె", tint: "#2f8b84" },
  { slug: "niger-oil", name: "Niger seed", te: "వెర్రి నువ్వుల నూనె", tint: "#7d6a38" },
  { slug: "flaxseed-oil", name: "Flaxseed", te: "అవిసె నూనె", tint: "#9a6c3f" },
  { slug: "kalonji-oil", name: "Kalonji", te: "కలోంజి నూనె", tint: "#3f4436" },
  { slug: "badam-oil", name: "Badam", te: "బాదం నూనె", tint: "#a07b55" },
  { slug: "castor-oil", name: "Castor", te: "ఆముదం", tint: "#5e544b" },
] as const;
