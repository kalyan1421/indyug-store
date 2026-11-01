// Shop page text (shop/page.tsx, ShopGrid.tsx). Telugu is a draft awaiting native review.

const en = {
  meta: {
    title: "Buy Cold Pressed Oil Online, Hyderabad | INDYUG",
    description: "Shop 10 cold pressed oils by pack size, 50 ml to 15 L. Price per litre shown. Delivered by INDYUG in Hyderabad. Pay COD or UPI.",
  },
  bannerKicker: "From our press",
  bannerTitle: "Choose the oil your kitchen reaches for.",
  bannerText: "Ten seeds, one honest range. Pick by flavour, use, or pack size and see the price per litre before you buy.",
  bannerFacts: ["10 oils", "50 ml to 15 L", "Pressed in Hyderabad"],
  filters: "Filters",
  search: "Search oils",
  use: "Use",
  uses: { all: "All", cooking: "Cooking", care: "Hair & skin", specialty: "Specialty" },
  packSize: "Pack size",
  unsure: "Not sure which oil?",
  unsureText: "Start with groundnut for everyday cooking and sesame for pickles.",
  guide: "Oil guide",
  showing: (n: number) => `Showing ${n} ${n === 1 ? "oil" : "oils"}`,
  apply: (n: number) => `Show ${n} ${n === 1 ? "oil" : "oils"}`,
  sort: "Sort",
  sorts: { default: "Sort: Most bought", low: "Price: low to high", high: "Price: high to low", az: "Name A–Z" },
  empty: "No oil comes in that pack size with this filter.",
  emptyText: "Try another size, or clear the filters.",
  clear: "Clear filters",
};

const te: typeof en = {
  meta: {
    title: "కోల్డ్ ప్రెస్డ్ నూనె ఆన్‌లైన్‌లో కొనండి, హైదరాబాద్ | INDYUG",
    description: "50 ml నుంచి 15 L వరకు ప్యాక్ సైజుల్లో 10 కోల్డ్ ప్రెస్డ్ నూనెలు. లీటరుకు ధర చూపిస్తాం. హైదరాబాద్‌లో INDYUG డెలివరీ. క్యాష్ ఆన్ డెలివరీ లేదా UPI.",
  },
  bannerKicker: "మా ప్రెస్ నుంచి",
  bannerTitle: "మీ వంటగది ఎంచుకునే నూనెను ఎంచుకోండి.",
  bannerText: "పది విత్తనాలు, ఒక నిజాయితీ శ్రేణి. రుచి, వాడకం లేదా ప్యాక్ సైజు ఆధారంగా ఎంచుకోండి.",
  bannerFacts: ["10 నూనెలు", "50 ml నుంచి 15 L", "హైదరాబాద్‌లో ప్రెస్ చేస్తాం"],
  filters: "ఫిల్టర్లు",
  search: "నూనెలను వెతకండి",
  use: "వాడకం",
  uses: { all: "అన్నీ", cooking: "వంట", care: "జుట్టు & చర్మం", specialty: "ప్రత్యేకం" },
  packSize: "ప్యాక్ సైజు",
  unsure: "ఏ నూనె తీసుకోవాలో తెలియట్లేదా?",
  unsureText: "రోజువారీ వంటకు వేరుశెనగ నూనెతో, ఊరగాయలకు నువ్వుల నూనెతో మొదలుపెట్టండి.",
  guide: "నూనెల గైడ్",
  showing: (n: number) => `${n} నూనెలు చూపిస్తున్నాం`,
  apply: (n: number) => `${n} నూనెలు చూపించండి`,
  sort: "క్రమం",
  sorts: { default: "క్రమం: ఎక్కువగా కొనేవి", low: "ధర: తక్కువ నుంచి ఎక్కువ", high: "ధర: ఎక్కువ నుంచి తక్కువ", az: "పేరు A–Z" },
  empty: "ఈ ఫిల్టర్‌తో ఆ ప్యాక్ సైజులో ఏ నూనె లేదు.",
  emptyText: "వేరే సైజు ప్రయత్నించండి, లేదా ఫిల్టర్లు తీసేయండి.",
  clear: "ఫిల్టర్లు తీసేయండి",
};

export const shop = { en, te };
