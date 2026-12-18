// Delivery-area pages (AREA_PAGES in src/data/content.json): page text, and Telugu for each area keyed by slug.
// Telugu is a draft awaiting native review.

import { AREA_PAGES } from "@/lib/content";
import type { Locale } from "@/lib/i18n";

type Area = (typeof AREA_PAGES)[number];

const en = {
  metaHub: "Cold Pressed Oil Shop in L.B. Nagar, Visit or Order | INDYUG",
  metaTitle: (area: string) => `Cold Pressed Oil Delivery in ${area} | INDYUG`,
  metaDesc: (area: string, pins: string, km: string) => `Cold pressed oils, each with its pressing date, delivered to ${area} (${pins}) from our L.B. Nagar unit, ${km} away. COD & UPI.`,
  home: "Home",
  areas: "Delivery areas",
  eyebrow: (pins: string, km: string) => `Delivery · ${pins} · ${km} from our unit`,
  title: (area: string) => `Cold pressed oil in ${area}`,
  pay: (free: string) => `Pay cash on delivery or online. Free delivery from ${free}.`,
  visit: "Visit the unit",
  directions: "Directions",
  popular: (area: string) => `Most ordered in ${area}`,
  also: "We also deliver to",
  faq: (area: string) => `Questions from ${area}`,
};

const te: typeof en = {
  metaHub: "ఎల్.బి. నగర్‌లో గానుగ నూనె షాప్: రండి లేదా ఆర్డర్ చేయండి | INDYUG",
  metaTitle: (area: string) => `${area} కి గానుగ నూనె డెలివరీ | INDYUG`,
  metaDesc: (area: string, pins: string, km: string) =>
    `${km} దూరంలోని మా ఎల్.బి. నగర్ యూనిట్ నుంచి ${area} (${pins}) కి గానుగ నూనెలు, ప్రతి సీసాపై గానుగ పట్టిన తేదీతో. క్యాష్ ఆన్ డెలివరీ & UPI.`,
  home: "హోమ్",
  areas: "డెలివరీ ప్రాంతాలు",
  eyebrow: (pins: string, km: string) => `డెలివరీ · ${pins} · మా యూనిట్ నుంచి ${km}`,
  title: (area: string) => `${area} లో గానుగ నూనె`,
  pay: (free: string) => `డెలివరీ అప్పుడు క్యాష్ ఇవ్వండి లేదా ఆన్‌లైన్‌లో చెల్లించండి. ${free} పైబడిన ఆర్డర్లకు డెలివరీ ఉచితం.`,
  visit: "యూనిట్‌కి రండి",
  directions: "దారి చూపించు",
  popular: (area: string) => `${area} లో ఎక్కువగా ఆర్డర్ చేసేవి`,
  also: "ఈ ప్రాంతాలకు కూడా డెలివరీ చేస్తాం",
  faq: (area: string) => `${area} నుంచి వచ్చే ప్రశ్నలు`,
};

export const areas = { en, te };

type AreaText = Pick<Area, "area" | "km" | "intro" | "note"> & Partial<Pick<Area, "pins" | "metaTitle" | "metaDesc" | "eyebrow">>;

const AREAS_TE: Record<string, AreaText> = {
  "cold-pressed-oil-hyderabad": {
    area: "హైదరాబాద్",
    pins: "111 పిన్‌కోడ్లు",
    km: "నగరం అంతటా",
    metaTitle: "హైదరాబాద్‌లో కోల్డ్ ప్రెస్డ్ నూనె, ఇంటికి డెలివరీ | INDYUG",
    metaDesc: "మా ఎల్.బి. నగర్ యూనిట్‌లో నెమ్మదిగా కోల్డ్ ప్రెస్ చేసిన పల్లి, నువ్వుల, కొబ్బరి, ఆవ, కుసుమ నూనెలు హైదరాబాద్ అంతటా ఇంటికి. ప్రతి సీసాపై తేదీ. క్యాష్ ఆన్ డెలివరీ & UPI.",
    eyebrow: "ఇంటికి డెలివరీ · హైదరాబాద్‌లో 111 పిన్‌కోడ్లు · మా ఎల్.బి. నగర్ యూనిట్ నుంచి",
    intro:
      "INDYUG బైరామల్‌గూడ, ఎల్.బి. నగర్‌లోని తన సొంత యూనిట్‌లో చిన్న బ్యాచ్‌లలో వంట నూనె తీసి, మా సిబ్బందితోనే హైదరాబాద్ అంతటా ఇంటికి తెస్తుంది. పల్లి, నువ్వుల, కొబ్బరి, ఆవ, కుసుమ నూనెలు, ఒకే గింజ నుంచి నెమ్మదిగా కోల్డ్ ప్రెస్ చేసినవి, ప్రతి సీసాపై తీసిన తేదీతో.",
    note: "తూర్పు హైదరాబాద్‌కి రోజూ ఉచిత డెలివరీ. మధ్య, పశ్చిమ, ఉత్తర హైదరాబాద్‌కి మరుసటి రోజు డెలివరీ. మీ డెలివరీ రోజు, ఛార్జ్ చూడటానికి పిన్‌కోడ్ టైప్ చేయండి.",
  },
  "cold-pressed-oil-lb-nagar": {
    area: "ఎల్.బి. నగర్",
    km: "0–2 కి.మీ.",
    intro:
      "మా గానుగ ఎల్.బి. నగర్ రింగ్ రోడ్డుకు కొన్ని నిమిషాల దూరంలోని బైరామల్‌గూడలో నడుస్తుంది. మీరు ఎల్.బి. నగర్‌లో ఉంటే ఇంటికి వెళ్తూ బాటిల్ తీసుకెళ్లవచ్చు, లేదా అదే రోజు మేమే మీ ఇంటికి తెస్తాం.",
    note: "యూనిట్‌కి వచ్చి నూనె నెమ్మదిగా కోల్డ్ ప్రెస్ అవ్వడం చూడవచ్చు. ఎవరైనా చూపించడానికి ఖాళీగా ఉండేలా ముందుగా ఫోన్ చేయండి.",
  },
  "cold-pressed-oil-dilsukhnagar": {
    area: "దిల్‌సుఖ్‌నగర్",
    km: "సుమారు 3 కి.మీ.",
    intro: "దిల్‌సుఖ్‌నగర్ మా బిజీ డెలివరీ రూట్లలో ఒకటి. ఇక్కడి కుటుంబాలు 1 L బాటిళ్లు ఆర్డర్ చేస్తారు, స్వీట్ షాపులు, టిఫిన్ సెంటర్లు 15 L వేరుశెనగ టిన్లు తీసుకుంటాయి.",
    note: "మధ్యాహ్నం 1 లోపు ఇచ్చిన ఆర్డర్లు సాధారణంగా అదే సాయంత్రం దిల్‌సుఖ్‌నగర్, చైతన్యపురికి చేరతాయి.",
  },
  "cold-pressed-oil-vanasthalipuram": {
    area: "వనస్థలిపురం",
    km: "సుమారు 4 కి.మీ.",
    intro: "వనస్థలిపురం, హస్తినాపురం బైరామల్‌గూడ నుంచి మా రోజువారీ రూట్‌లోనే ఉన్నాయి.",
    note: "వనస్థలిపురంలోని అపార్ట్‌మెంట్ అసోసియేషన్లు శాంప్లింగ్ స్టాల్ బుక్ చేసుకోవచ్చు: మేము నూనెలు తెస్తాం, కొనే ముందు రుచి చూడండి.",
  },
  "cold-pressed-oil-nagole": {
    area: "నాగోల్",
    km: "సుమారు 4 కి.మీ.",
    intro: "మెట్రో స్టేషన్ వైపు నుంచి బండ్లగూడ రోడ్డు వరకు, నాగోల్, మన్సూరాబాద్‌కి రోజూ డెలివరీ చేస్తాం.",
    note: "నాగోల్‌లోని గేటెడ్ కమ్యూనిటీలు అందరూ కలిసి ఒకే ఆర్డర్ ఇస్తే గేటు వరకు ఉచిత డెలివరీ.",
  },
  "cold-pressed-oil-hayathnagar": {
    area: "హయత్‌నగర్",
    km: "సుమారు 8 కి.మీ.",
    intro: "హయత్‌నగర్, పెద్ద అంబర్‌పేట్ మా సోమ, బుధ, శుక్రవారం రూట్‌లో ఉన్నాయి.",
    note: "డెలివరీ రోజుకు ముందు రోజు సాయంత్రం లోపు ఆర్డర్ ఇవ్వండి, తర్వాతి ట్రిప్‌లో తెస్తాం.",
  },
  "cold-pressed-oil-uppal": {
    area: "ఉప్పల్, బోడుప్పల్",
    km: "సుమారు 9 కి.మీ.",
    intro: "ఉప్పల్, బోడుప్పల్‌కి మంగళ, గురు, శనివారాల్లో డెలివరీ.",
    note: "ఇక్కడ 5 L టిన్లే ఎక్కువగా ఆర్డర్ అవుతాయి; నలుగురు ఉన్న కుటుంబానికి ఒక టిన్ సుమారు నెల వస్తుంది.",
  },
};

/**
 * The delivery-area pages in this language (slugs, pincodes and flags unchanged). The English-only sections and
 * FAQs are dropped from Telugu pages until they have a Telugu version.
 */
export function areasFor(lang: Locale): Area[] {
  return lang === "en" ? AREA_PAGES : AREA_PAGES.map((a) => ({ ...a, sections: undefined, faqs: undefined, ...(AREAS_TE[a.slug] ?? {}) }));
}
