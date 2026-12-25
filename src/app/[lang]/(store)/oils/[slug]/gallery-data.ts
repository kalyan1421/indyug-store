// Extra product-page images, by product slug. These are the Amazon listing set (website copies in
// public/products/<oil>-1l/), without prices in the pictures so the page can change them freely.
// To add or reorder images, edit the list: the page, alt text and thumbnails follow.
// Replacing a picture: give the file a new name (-v2). Resized copies of the old one are cached for a week by name.
import type { Locale } from "@/lib/i18n";

type Entry = { file: string; alt: Record<Locale, string> };

const GROUNDNUT: Entry[] = [
  { file: "02-main-styled", alt: { en: "INDYUG groundnut oil bottle in front of groundnuts, slow cold pressed", te: "వేరుశెనగల ముందు INDYUG వేరుశెనగ నూనె సీసా, నెమ్మదిగా కోల్డ్ ప్రెస్" } },
  { file: "01-main", alt: { en: "INDYUG cold pressed groundnut oil, 1 litre bottle", te: "INDYUG కోల్డ్ ప్రెస్డ్ వేరుశెనగ నూనె, 1 లీటర్ సీసా" } },
  { file: "03-hero", alt: { en: "Groundnut oil: single seed, nothing added, not refined, pressed in Hyderabad", te: "వేరుశెనగ నూనె: ఒకే విత్తనం, ఏమీ కలపలేదు, రిఫైన్ చేయలేదు, హైదరాబాద్‌లో ప్రెస్" } },
  { file: "04-benefits", alt: { en: "Why groundnut oil belongs in your kitchen: MUFA, vitamin E, nutty aroma, everyday cooking", te: "వేరుశెనగ నూనె మీ వంటగదికి ఎందుకు: MUFA, విటమిన్ E, నట్టి సువాసన, రోజువారీ వంట" } },
  { file: "05-nutrition", alt: { en: "Nutrition information per 100 g of INDYUG groundnut oil", te: "INDYUG వేరుశెనగ నూనె 100 గ్రాములకు పోషక వివరాలు" } },
  { file: "06-process", alt: { en: "How it is made: cleaned, slow cold pressed, settled naturally, filtered and bottled", te: "ఎలా తయారవుతుంది: శుభ్రం, నెమ్మదిగా కోల్డ్ ప్రెస్, సహజంగా నిలవడం, వడపోత, బాటిలింగ్" } },
  { file: "07-telugu-meals", alt: { en: "Groundnut oil for popu, pulusu and pachadi: vada, pulihora, mirchi bajji", te: "పోపు, పులుసు, పచ్చడి కోసం వేరుశెనగ నూనె: వడ, పులిహోర, మిర్చి బజ్జీ" } },
  { file: "08-five-oils-v2", alt: { en: "The INDYUG family: groundnut, coconut, mustard, safflower and sesame oils", te: "INDYUG కుటుంబం: వేరుశెనగ, కొబ్బరి, ఆవ, కుసుమ, నువ్వుల నూనెలు" } },
  { file: "09-trust-v3", alt: { en: "Guided by ICAR-IIOR, Hyderabad: best before, storage and pack sizes", te: "హైదరాబాద్ ICAR-IIOR మార్గదర్శనం: బెస్ట్ బిఫోర్, నిల్వ, ప్యాక్ సైజులు" } },
];

const COCONUT: Entry[] = [
  { file: "02-main-styled", alt: { en: "INDYUG coconut oil bottle, slow cold pressed", te: "INDYUG కొబ్బరి నూనె సీసా, నెమ్మదిగా కోల్డ్ ప్రెస్" } },
  { file: "01-main", alt: { en: "INDYUG cold pressed coconut oil, 1 litre bottle", te: "INDYUG కోల్డ్ ప్రెస్డ్ కొబ్బరి నూనె, 1 లీటర్ సీసా" } },
  { file: "03-hero", alt: { en: "Coconut oil: single seed, nothing added, not refined, pressed in Hyderabad", te: "కొబ్బరి నూనె: ఒకే విత్తనం, ఏమీ కలపలేదు, రిఫైన్ చేయలేదు, హైదరాబాద్‌లో ప్రెస్" } },
  { file: "04-benefits", alt: { en: "Why coconut oil belongs in your kitchen: aroma, taste and everyday cooking", te: "కొబ్బరి నూనె మీ వంటగదికి ఎందుకు: సువాసన, రుచి, రోజువారీ వంట" } },
  { file: "05-nutrition", alt: { en: "Nutrition information per 100 g of INDYUG coconut oil", te: "INDYUG కొబ్బరి నూనె 100 గ్రాములకు పోషక వివరాలు" } },
  { file: "06-process", alt: { en: "How it is made: cleaned, slow cold pressed, settled naturally, filtered and bottled", te: "ఎలా తయారవుతుంది: శుభ్రం, నెమ్మదిగా కోల్డ్ ప్రెస్, సహజంగా నిలవడం, వడపోత, బాటిలింగ్" } },
  { file: "07-telugu-meals", alt: { en: "Telugu dishes cooked with coconut oil", te: "కొబ్బరి నూనెతో వండిన తెలుగు వంటకాలు" } },
  { file: "08-five-oils", alt: { en: "The INDYUG family: groundnut, coconut, mustard, safflower and sesame oils", te: "INDYUG కుటుంబం: వేరుశెనగ, కొబ్బరి, ఆవ, కుసుమ, నువ్వుల నూనెలు" } },
  { file: "09-trust", alt: { en: "Guided by ICAR-IIOR, Hyderabad: best before, storage and pack sizes", te: "హైదరాబాద్ ICAR-IIOR మార్గదర్శనం: బెస్ట్ బిఫోర్, నిల్వ, ప్యాక్ సైజులు" } },
];

// Mustard is "slow pressed", never "cold pressed", until there is an AITC lab report (FSSAI).
const MUSTARD: Entry[] = [
  { file: "02-main-styled", alt: { en: "INDYUG mustard oil bottle, slow pressed", te: "INDYUG ఆవ నూనె సీసా, నెమ్మదిగా ఆడించినది" } },
  { file: "01-main", alt: { en: "INDYUG slow pressed mustard oil, 1 litre bottle", te: "INDYUG నెమ్మదిగా ఆడించిన ఆవ నూనె, 1 లీటర్ సీసా" } },
  { file: "03-hero", alt: { en: "Mustard oil: single seed, nothing added, not refined, pressed in Hyderabad", te: "ఆవ నూనె: ఒకే విత్తనం, ఏమీ కలపలేదు, రిఫైన్ చేయలేదు, హైదరాబాద్‌లో ప్రెస్" } },
  { file: "04-benefits", alt: { en: "Why mustard oil belongs in your kitchen: aroma, taste and everyday cooking", te: "ఆవ నూనె మీ వంటగదికి ఎందుకు: సువాసన, రుచి, రోజువారీ వంట" } },
  { file: "05-nutrition", alt: { en: "Nutrition information per 100 g of INDYUG mustard oil", te: "INDYUG ఆవ నూనె 100 గ్రాములకు పోషక వివరాలు" } },
  { file: "06-process", alt: { en: "How it is made: cleaned, slow pressed, settled naturally, filtered and bottled", te: "ఎలా తయారవుతుంది: శుభ్రం, నెమ్మదిగా ఆడించడం, సహజంగా నిలవడం, వడపోత, బాటిలింగ్" } },
  { file: "07-telugu-meals", alt: { en: "Telugu dishes cooked with mustard oil", te: "ఆవ నూనెతో వండిన తెలుగు వంటకాలు" } },
  { file: "08-five-oils", alt: { en: "The INDYUG family: groundnut, coconut, mustard, safflower and sesame oils", te: "INDYUG కుటుంబం: వేరుశెనగ, కొబ్బరి, ఆవ, కుసుమ, నువ్వుల నూనెలు" } },
  { file: "09-trust-v2", alt: { en: "Guided by ICAR-IIOR, Hyderabad: best before, storage and pack sizes", te: "హైదరాబాద్ ICAR-IIOR మార్గదర్శనం: బెస్ట్ బిఫోర్, నిల్వ, ప్యాక్ సైజులు" } },
];

const SAFFLOWER: Entry[] = [
  { file: "02-main-styled", alt: { en: "INDYUG safflower oil bottle, slow cold pressed", te: "INDYUG కుసుమ నూనె సీసా, నెమ్మదిగా కోల్డ్ ప్రెస్" } },
  { file: "01-main", alt: { en: "INDYUG cold pressed safflower oil, 1 litre bottle", te: "INDYUG కోల్డ్ ప్రెస్డ్ కుసుమ నూనె, 1 లీటర్ సీసా" } },
  { file: "03-hero", alt: { en: "Safflower oil: single seed, nothing added, not refined, pressed in Hyderabad", te: "కుసుమ నూనె: ఒకే విత్తనం, ఏమీ కలపలేదు, రిఫైన్ చేయలేదు, హైదరాబాద్‌లో ప్రెస్" } },
  { file: "04-benefits", alt: { en: "Why safflower oil belongs in your kitchen: aroma, taste and everyday cooking", te: "కుసుమ నూనె మీ వంటగదికి ఎందుకు: సువాసన, రుచి, రోజువారీ వంట" } },
  { file: "05-nutrition", alt: { en: "Nutrition information per 100 g of INDYUG safflower oil", te: "INDYUG కుసుమ నూనె 100 గ్రాములకు పోషక వివరాలు" } },
  { file: "06-process", alt: { en: "How it is made: cleaned, slow cold pressed, settled naturally, filtered and bottled", te: "ఎలా తయారవుతుంది: శుభ్రం, నెమ్మదిగా కోల్డ్ ప్రెస్, సహజంగా నిలవడం, వడపోత, బాటిలింగ్" } },
  { file: "07-telugu-meals", alt: { en: "Telugu dishes cooked with safflower oil", te: "కుసుమ నూనెతో వండిన తెలుగు వంటకాలు" } },
  { file: "08-five-oils", alt: { en: "The INDYUG family: groundnut, coconut, mustard, safflower and sesame oils", te: "INDYUG కుటుంబం: వేరుశెనగ, కొబ్బరి, ఆవ, కుసుమ, నువ్వుల నూనెలు" } },
  { file: "09-trust-v2", alt: { en: "Guided by ICAR-IIOR, Hyderabad: best before, storage and pack sizes", te: "హైదరాబాద్ ICAR-IIOR మార్గదర్శనం: బెస్ట్ బిఫోర్, నిల్వ, ప్యాక్ సైజులు" } },
];

const SESAME: Entry[] = [
  { file: "02-main-styled", alt: { en: "INDYUG sesame oil bottle, slow cold pressed", te: "INDYUG నువ్వుల నూనె సీసా, నెమ్మదిగా కోల్డ్ ప్రెస్" } },
  { file: "01-main", alt: { en: "INDYUG cold pressed sesame oil, 1 litre bottle", te: "INDYUG కోల్డ్ ప్రెస్డ్ నువ్వుల నూనె, 1 లీటర్ సీసా" } },
  { file: "03-hero", alt: { en: "Sesame oil: single seed, nothing added, not refined, pressed in Hyderabad", te: "నువ్వుల నూనె: ఒకే విత్తనం, ఏమీ కలపలేదు, రిఫైన్ చేయలేదు, హైదరాబాద్‌లో ప్రెస్" } },
  { file: "04-benefits", alt: { en: "Why sesame oil belongs in your kitchen: aroma, taste and everyday cooking", te: "నువ్వుల నూనె మీ వంటగదికి ఎందుకు: సువాసన, రుచి, రోజువారీ వంట" } },
  { file: "05-nutrition", alt: { en: "Nutrition information per 100 g of INDYUG sesame oil", te: "INDYUG నువ్వుల నూనె 100 గ్రాములకు పోషక వివరాలు" } },
  { file: "06-process", alt: { en: "How it is made: cleaned, slow cold pressed, settled naturally, filtered and bottled", te: "ఎలా తయారవుతుంది: శుభ్రం, నెమ్మదిగా కోల్డ్ ప్రెస్, సహజంగా నిలవడం, వడపోత, బాటిలింగ్" } },
  { file: "07-telugu-meals", alt: { en: "Telugu dishes cooked with sesame oil", te: "నువ్వుల నూనెతో వండిన తెలుగు వంటకాలు" } },
  { file: "08-five-oils", alt: { en: "The INDYUG family: groundnut, coconut, mustard, safflower and sesame oils", te: "INDYUG కుటుంబం: వేరుశెనగ, కొబ్బరి, ఆవ, కుసుమ, నువ్వుల నూనెలు" } },
  { file: "09-trust-v2", alt: { en: "Guided by ICAR-IIOR, Hyderabad: best before, storage and pack sizes", te: "హైదరాబాద్ ICAR-IIOR మార్గదర్శనం: బెస్ట్ బిఫోర్, నిల్వ, ప్యాక్ సైజులు" } },
];

const SETS: Record<string, Entry[]> = {
  "groundnut-oil": GROUNDNUT,
  "coconut-oil": COCONUT,
  "mustard-oil": MUSTARD,
  "safflower-oil": SAFFLOWER,
  "sesame-oil": SESAME,
};
const DIR: Record<string, string> = {
  "groundnut-oil": "groundnut-1l",
  "coconut-oil": "coconut-1l",
  "mustard-oil": "mustard-1l",
  "safflower-oil": "safflower-1l",
  "sesame-oil": "sesame-1l",
};

export function gallerySlides(slug: string, lang: Locale) {
  const set = SETS[slug];
  if (!set) return [];
  return set.map((e) => ({ src: `/products/${DIR[slug]}/${DIR[slug]}-${e.file}.webp`, alt: e.alt[lang] }));
}
