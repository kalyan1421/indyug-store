// Oil guide text: the index page, and Telugu versions of every article in ARTICLES (src/lib/content.ts), keyed by
// slug with the same shape. Telugu is a draft awaiting native review.

import { ARTICLES, type Article } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import type { OilUse } from "@/lib/types";

const en = {
  metaTitle: "Oil Guide: Cold Pressed Oil Explained | INDYUG",
  metaDesc: "Plain answers about cold pressed oil: what it means, which oil for what, and how to rotate oils in a Telugu kitchen.",
  eyebrow: "Oil guide",
  title: "Know your oil.",
  lede: "Plain answers about pressing, cooking and choosing oil. No miracle claims.",
  card: "Guide",
  read: "Read",
  tableTitle: "Which oil for what",
  colOil: "Oil",
  colTe: "Telugu",
  colType: "Type",
  colBest: "Best for",
  use: { cooking: "Cooking", both: "Cooking & care", specialty: "Specialty", care: "Personal care", other: "" } as Record<OilUse, string>,
  articleMeta: (title: string) => `${title} | INDYUG Oil Guide`,
  home: "Home",
  shortAnswer: "Short answer:",
  shop: "Shop the oils",
  wa: "Ask on WhatsApp",
  waText: (title: string) => `Hi INDYUG, I read "${title}" on your website. `,
  minRead: (n: number) => `${n} min read`,
  updated: "Updated",
  inThisGuide: "Oils in this guide",
  howMade: "See how we press it",
  plan: "Your four-month plan",
  planLede: "One oil a month, in this order. Then start again.",
  reel: "Satish on rotating the seed",
  more: "Keep reading",
};

const te: typeof en = {
  metaTitle: "నూనె గైడ్: గానుగ నూనె గురించి సూటిగా | INDYUG",
  metaDesc: "గానుగ నూనె గురించి సూటి సమాధానాలు: దాని అర్థం ఏంటి, ఏ వంటకు ఏ నూనె, తెలుగు వంటింట్లో నూనెలు ఎలా మార్చి వాడాలి.",
  eyebrow: "నూనె గైడ్",
  title: "మీ నూనె గురించి తెలుసుకోండి.",
  lede: "ఆడించడం, వంట, నూనె ఎంపిక గురించి సూటి సమాధానాలు. అద్భుతాల హామీలు లేవు.",
  card: "గైడ్",
  read: "చదవండి",
  tableTitle: "ఏ వంటకు ఏ నూనె",
  colOil: "నూనె",
  colTe: "తెలుగు పేరు",
  colType: "రకం",
  colBest: "దేనికి బాగుంటుంది",
  use: { cooking: "వంటకు", both: "వంటకు & సంరక్షణకు", specialty: "ప్రత్యేకం", care: "వ్యక్తిగత సంరక్షణ", other: "" },
  articleMeta: (title: string) => `${title} | INDYUG నూనె గైడ్`,
  home: "హోమ్",
  shortAnswer: "క్లుప్తంగా:",
  shop: "నూనెలు చూడండి",
  wa: "WhatsAppలో అడగండి",
  waText: (title: string) => `నమస్తే INDYUG, మీ వెబ్‌సైట్‌లో "${title}" చదివాను. `,
  minRead: (n: number) => `${n} నిమిషాల చదువు`,
  updated: "నవీకరించింది",
  inThisGuide: "ఈ గైడ్‌లోని నూనెలు",
  howMade: "మేం ఎలా ఆడిస్తామో చూడండి",
  plan: "మీ నాలుగు నెలల ప్రణాళిక",
  planLede: "నెలకు ఒక నూనె, ఈ క్రమంలో. తర్వాత మళ్లీ మొదటి నుండి.",
  reel: "గింజను మార్చడం గురించి సతీష్",
  more: "ఇంకా చదవండి",
};

export const guide = { en, te };

// Blog (posts from the admin; the guide articles live there now).
const blogEn = {
  metaTitle: "Blog: Cold Pressed Oil, Cooking and Pressing | INDYUG",
  metaDesc: "Notes from our press in L.B. Nagar: cold pressed oil explained, which oil for which dish, festivals and the seeds we press.",
  eyebrow: "Blog",
  title: "From the press.",
  lede: "Plain writing about oil, seeds and Telugu kitchens. No miracle claims.",
  read: "Read",
  empty: "The first posts are on their way.",
  allPosts: "All articles",
  articleMeta: (title: string) => `${title} | INDYUG`,
  inEnglish: "This article is in English for now.",
};

const blogTe: typeof blogEn = {
  metaTitle: "బ్లాగ్: గానుగ నూనె, వంట, ఆడించడం | INDYUG",
  metaDesc: "ఎల్.బి. నగర్‌లోని మా గానుగ నుంచి: గానుగ నూనె అంటే ఏంటి, ఏ వంటకు ఏ నూనె, పండుగలు, మేం ఆడించే గింజలు.",
  eyebrow: "బ్లాగ్",
  title: "గానుగ నుంచి.",
  lede: "నూనె, గింజలు, తెలుగు వంటిల్లు గురించి సూటిగా. అద్భుతాల హామీలు లేవు.",
  read: "చదవండి",
  empty: "మొదటి వ్యాసాలు త్వరలో.",
  allPosts: "అన్ని వ్యాసాలు",
  articleMeta: (title: string) => `${title} | INDYUG`,
  inEnglish: "ఈ వ్యాసం ప్రస్తుతానికి ఇంగ్లీష్‌లో ఉంది.",
};

export const blog = { en: blogEn, te: blogTe };

type ArticleText = Pick<Article, "title" | "summary" | "paragraphs">;

const ARTICLES_TE: Record<string, ArticleText> = {
  "what-is-cold-pressed": {
    title: "గానుగ (కోల్డ్ ప్రెస్డ్) నూనె అంటే నిజంగా ఏంటి?",
    summary: "కోల్డ్ ప్రెస్డ్ నూనెను బయటి వేడి, ద్రావకాలు లేకుండా, సుమారు 50 °C లోపే విత్తనం నుంచి ఆడిస్తారు.",
    paragraphs: [
      "కోల్డ్ ప్రెస్డ్ అంటే విత్తనం నుంచి నూనెను యంత్రంతో పిండి తీయడం, బయటి వేడి లేకుండా, ఏ ద్రావకం లేకుండా. ఆడించేటప్పుడు రాపిడి వల్ల విత్తనం కొంచెం వేడెక్కుతుంది, కానీ నెమ్మదిగా ఆడిస్తే 50 °C లోపే ఉంటుంది.",
      "గానుగ నూనె కూడా ఒక రకమైన కోల్డ్ ప్రెస్సింగే. గానుగ, లేదా ఘానీ, నెమ్మదిగా తిరిగే చెక్క రోలు, రోకలి. స్టీల్ ఎక్స్‌పెల్లర్‌ను కూడా నెమ్మదిగా, చల్లగా నడిపితే అది కూడా కోల్డ్ ప్రెస్ చేయగలదు.",
      "రిఫైన్డ్ నూనె కూడా ఇలాగే మొదలవుతుంది, కానీ మిగిలిన పిండిని ద్రావకంలో నానబెట్టి చివరి నూనె చుక్క వరకు తీస్తారు. తర్వాత ఎక్కువ వేడిలో బ్లీచ్ చేసి, వాసన తీసేస్తారు. అది షెల్ఫ్ మీద ఎక్కువ రోజులు ఉంటుంది, దాదాపు వాసనే ఉండదు.",
      "గానుగ నూనెకు దాని విత్తనం రంగు, వాసన అలాగే ఉంటాయి. నెమ్మదిగా ఆడిస్తే ప్రతి కిలో విత్తనానికి తక్కువ నూనె వస్తుంది, అందుకే ధర ఎక్కువ.",
    ],
  },
  "rotate-the-seed": {
    title: "విత్తనం మార్చండి: ఒక్క నూనె ఎందుకు సరిపోదు",
    summary: "ఎప్పుడూ ఒకే నూనె వాడకుండా ప్రతి నెలా వేరే నూనెకు మారండి, అప్పుడు మీ వంటింటికి వేర్వేరు కొవ్వులు, రుచులు అందుతాయి.",
    paragraphs: [
      "ప్రతి విత్తనంలో కొవ్వుల మిశ్రమం వేరుగా ఉంటుంది. వేరుశెనగ, నువ్వుల నూనెల్లో మోనోఅన్‌శాచ్యురేటెడ్, పాలీఅన్‌శాచ్యురేటెడ్ కొవ్వులు వేర్వేరు నిష్పత్తుల్లో ఉంటాయి; ఆవ నూనెకి దాని ప్రత్యేకత ఉంది; కొబ్బరి నూనెలో ఎక్కువగా శాచ్యురేటెడ్ కొవ్వు ఉంటుంది.",
      "సతీష్ గారి సలహా సింపుల్: బ్రాండ్ కాదు, విత్తనం మార్చండి. ఒక నెల ఒక నూనె వాడి, తర్వాత వేరే విత్తనానికి మారండి. ఒక సులువైన ప్లాన్: మొదటి నెల వేరుశెనగ, రెండో నెల కుసుమ, మూడో నెల నువ్వులు, నాలుగో నెల ఆవ.",
      "మార్చి వాడితే వంట కూడా ఆసక్తిగా ఉంటుంది. నువ్వుల నూనెలో పచ్చళ్లకు వేరే రుచి వస్తుంది; చేపల పులుసుకు ఆవ నూనె కావాలి; రోజువారీ తాలింపుకు వేరుశెనగ నూనే బాగుంటుంది.",
      "చిన్న ప్యాక్‌లతో ఇది సులువు. 5 L టిన్ కొనే ముందు కొత్త నూనె 500 ml ట్రై చేయండి.",
    ],
  },
  "which-oil-for-deepam": {
    title: "కార్తీక దీపానికి ఏ నూనె?",
    summary: "దీపాలకు నువ్వుల నూనె సంప్రదాయ ఎంపిక; తక్కువ పొగతో స్థిరంగా వెలుగుతుంది.",
    paragraphs: [
      "కార్తీక మాసంలో చాలా తెలుగు కుటుంబాలు ప్రతి సాయంత్రం దీపం వెలిగిస్తాయి. నువ్వుల నూనె సంప్రదాయ ఎంపిక. ఇది స్థిరంగా వెలుగుతుంది, మంట స్పష్టంగా ఉంటుంది.",
      "పత్తి వత్తి వాడి, ప్రమిదను మూడింట రెండు వంతుల వరకు నింపండి. 500 ml బాటిల్‌తో ఒక చిన్న ప్రమిదను సుమారు రెండు వారాలు ప్రతి సాయంత్రం వెలిగించవచ్చు; నెల మొత్తానికి చాలా ఇళ్లకు 1 L బాటిల్ సరిపోతుంది.",
      "కార్తీక పౌర్ణమికి చాలా కుటుంబాలు 365 వత్తులు వెలిగిస్తాయి. ఆ ఒక్క రాత్రికే 300 నుంచి 500 ml అనుకోండి.",
      "వంట నూనె, దీపం నూనె వేరువేరుగా ఉంచండి, రెండింటినీ వేడికి దూరంగా పెట్టండి.",
    ],
  },
};

/** The guide articles in this language (same slugs and dates; title, summary and paragraphs translated). */
export function articlesFor(lang: Locale): Article[] {
  return lang === "en" ? ARTICLES : ARTICLES.map((a) => ({ ...a, ...(ARTICLES_TE[a.slug] ?? {}) }));
}
