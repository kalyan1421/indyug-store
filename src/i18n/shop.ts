// Shop page text (shop/page.tsx, ShopGrid.tsx). Telugu is a draft awaiting native review.

const en = {
  meta: {
    title: "Buy Cold Pressed Oil Online, Hyderabad | INDYUG",
    description: "Shop INDYUG cold pressed oils and more, 500 ml to 15 L. Price per litre shown. Delivered by INDYUG in Hyderabad. Pay COD or UPI.",
  },
  bannerKicker: "The INDYUG store",
  bannerTitle: "Everything from our press, in one store.",
  bannerText: "Slow cold pressed oils and more for your kitchen. Pick by use or pack size and see the price before you buy.",
  bannerFacts: ["Slow cold pressed", "500 ml to 15 L", "Delivered in Hyderabad"],
  filters: "Filters",
  search: "Search products",
  use: "Use",
  uses: { all: "All", oils: "Oils", other: "Other products" }, // the rest are categories from the admin
  packSize: "Pack size",
  unsure: "Not sure which oil?",
  unsureText: "Start with groundnut for everyday cooking and sesame for pickles.",
  guide: "Oil guide",
  showing: (n: number) => `Showing ${n} ${n === 1 ? "product" : "products"}`,
  apply: (n: number) => `Show ${n} ${n === 1 ? "product" : "products"}`,
  sort: "Sort",
  sorts: { default: "Sort: Most bought", low: "Price: low to high", high: "Price: high to low", az: "Name A–Z" },
  empty: "Nothing matches these filters.",
  emptyText: "Try another size, or clear the filters.",
  clear: "Clear filters",
};

const te: typeof en = {
  meta: {
    title: "కోల్డ్ ప్రెస్డ్ నూనె ఆన్‌లైన్‌లో కొనండి, హైదరాబాద్ | INDYUG",
    description: "INDYUG కోల్డ్ ప్రెస్డ్ నూనెలు, ఇంకా మరెన్నో. 500 ml నుంచి 15 L వరకు. హైదరాబాద్‌లో INDYUG డెలివరీ. క్యాష్ ఆన్ డెలివరీ లేదా UPI.",
  },
  bannerKicker: "INDYUG స్టోర్",
  bannerTitle: "మా ప్రెస్ నుంచి వచ్చేవన్నీ, ఒకే స్టోర్‌లో.",
  bannerText: "నెమ్మదిగా కోల్డ్ ప్రెస్ చేసిన నూనెలు, మీ వంటగదికి ఇంకా మరెన్నో. వాడకం లేదా ప్యాక్ సైజు ఆధారంగా ఎంచుకోండి.",
  bannerFacts: ["నెమ్మదిగా కోల్డ్ ప్రెస్", "500 ml నుంచి 15 L", "హైదరాబాద్‌లో డెలివరీ"],
  filters: "ఫిల్టర్లు",
  search: "ఉత్పత్తులను వెతకండి",
  use: "వాడకం",
  uses: { all: "అన్నీ", oils: "నూనెలు", other: "ఇతర ఉత్పత్తులు" },
  packSize: "ప్యాక్ సైజు",
  unsure: "ఏ నూనె తీసుకోవాలో తెలియట్లేదా?",
  unsureText: "రోజువారీ వంటకు వేరుశెనగ నూనెతో, ఊరగాయలకు నువ్వుల నూనెతో మొదలుపెట్టండి.",
  guide: "నూనెల గైడ్",
  showing: (n: number) => `${n} ఉత్పత్తులు చూపిస్తున్నాం`,
  apply: (n: number) => `${n} ఉత్పత్తులు చూపించండి`,
  sort: "క్రమం",
  sorts: { default: "క్రమం: ఎక్కువగా కొనేవి", low: "ధర: తక్కువ నుంచి ఎక్కువ", high: "ధర: ఎక్కువ నుంచి తక్కువ", az: "పేరు A–Z" },
  empty: "ఈ ఫిల్టర్లకు సరిపోయేవి ఏవీ లేవు.",
  emptyText: "వేరే సైజు ప్రయత్నించండి, లేదా ఫిల్టర్లు తీసేయండి.",
  clear: "ఫిల్టర్లు తీసేయండి",
};

export const shop = { en, te };
